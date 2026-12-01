import { Router } from "express";
import { z } from "zod";
import { Entity, Invoice, InvoiceEvent, RuleEvaluation, User } from "../../models";
import { authenticate, check } from "../../middleware/auth";
import { badRequest, notFound } from "../../shared/errors";
import { move } from "../invoices/service";
import { releaseLimit } from "../programs/limit";
import { audit } from "../../shared/audit";

export const creditRouter = Router();
creditRouter.use(authenticate);

creditRouter.get("/queue", async (req, res) => {
  check(req, "credit:review", {});
  const items = await Invoice.find({ status: "ENGINE_EVALUATED" }).sort({ createdAt: 1 }).lean();
  res.json(items);
});

creditRouter.post("/:invoiceId/recommend", async (req, res) => {
  const body = z.object({ recommendation: z.enum(["APPROVE", "REJECT"]), notes: z.string().min(3) }).parse(req.body);
  check(req, "credit:review", {});
  const inv = await Invoice.findById(req.params.invoiceId);
  if (!inv) throw notFound("Invoice");
  if (inv.status !== "ENGINE_EVALUATED") throw badRequest("Invoice is not waiting for review");
  inv.recommendedBy = req.actor.id as any;
  inv.recommendation = body.recommendation;
  await inv.save();
  await audit(req, "credit.recommend", String(inv._id), null, body);
  res.json(inv);
});

creditRouter.post("/:invoiceId/decision", async (req, res) => {
  const body = z.object({ decision: z.enum(["APPROVE", "REJECT"]), remarks: z.string().min(3) }).parse(req.body);
  const inv = await Invoice.findById(req.params.invoiceId);
  if (!inv) throw notFound("Invoice");
  if (!inv.recommendedBy) throw badRequest("Needs an analyst recommendation first");
  check(req, "invoice:approve", {
    amount: inv.financedAmount ?? inv.amount,
    createdBy: String(inv.createdBy),
    recommendedBy: String(inv.recommendedBy),
  });
  if (body.decision === "APPROVE") {
    await move(inv, "APPROVED", req.actor.id, { approvedBy: req.actor.id }, undefined, body.remarks);
  } else {
    await move(inv, "REJECTED", req.actor.id, {}, undefined, body.remarks);
    await releaseLimit(inv.programId, inv.financedAmount ?? 0);
  }
  await audit(req, `credit.${body.decision.toLowerCase()}`, String(inv._id), null, body);
  res.json(inv);
});

// what this person has recommended, approved or rejected, with the remarks and the engine result behind it
creditRouter.get("/history", async (req, res) => {
  const view = z.enum(["recommendations", "approved", "rejected"]).parse(req.query.view);
  check(req, view === "recommendations" ? "credit:review" : "invoice:approve", {});
  let filter: Record<string, unknown>;
  if (view === "recommendations") filter = { recommendedBy: req.actor.id };
  else if (view === "approved") filter = { approvedBy: req.actor.id };
  else filter = { status: "REJECTED", _id: { $in: await InvoiceEvent.distinct("invoiceId", { to: "REJECTED", actor: req.actor.id }) } };

  const invoices = await Invoice.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
  const ids = invoices.map((i) => i._id);
  const entities = new Map((await Entity.find({ _id: { $in: invoices.flatMap((i) => [i.buyerId, i.supplierId]) } }).select("legalName").lean()).map((e) => [String(e._id), e.legalName]));
  const events = await InvoiceEvent.find({ invoiceId: { $in: ids }, to: { $in: ["APPROVED", "REJECTED"] } }).sort({ createdAt: -1 }).lean();
  const evals = await RuleEvaluation.find({ invoiceId: { $in: ids } }).sort({ createdAt: -1 }).lean();
  const people = new Map((await User.find({ _id: { $in: invoices.map((i) => i.recommendedBy).filter(Boolean) } }).select("name").lean()).map((u) => [String(u._id), u.name]));
  res.json(invoices.map((i: any) => {
    const decision = events.find((e) => String(e.invoiceId) === String(i._id) && String(e.actor) === req.actor.id) ?? events.find((e) => String(e.invoiceId) === String(i._id));
    const ev: any = evals.find((e) => String(e.invoiceId) === String(i._id));
    return {
      id: i._id, number: i.number, supplier: entities.get(String(i.supplierId)), buyer: entities.get(String(i.buyerId)),
      amount: i.amount, financedAmount: i.financedAmount, status: i.status, recommendation: i.recommendation,
      recommendedBy: people.get(String(i.recommendedBy)), remarks: decision?.note, decidedAt: (decision as any)?.createdAt,
      rate: ev?.result?.rate, ruleSetVersion: ev?.ruleSetVersion,
    };
  }));
});

// the approver's own limit and the invoices waiting that are above it
creditRouter.get("/limit", async (req, res) => {
  check(req, "invoice:approve", {});
  const limit = req.actor.approvalLimit ?? null;
  const waiting = await Invoice.find({ status: "ENGINE_EVALUATED", recommendedBy: { $exists: true } }).sort({ createdAt: 1 }).lean();
  const above = limit === null ? [] : waiting.filter((i) => (i.financedAmount ?? i.amount) > limit);
  res.json({
    approvalLimit: limit, waiting: waiting.length,
    above: above.map((i) => ({ id: i._id, number: i.number, amount: i.financedAmount ?? i.amount })),
  });
});
