import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, as, disburse, newInvoice, resetDb, seedWorld, startDb, stopDb, toApproved } from "./helpers";
import { AuditLog, Entity, Invoice, Program } from "../src/models";

let w: Awaited<ReturnType<typeof seedWorld>>;

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await resetDb();
  w = await seedWorld(5000000 * 100);
});

async function repaid(number: string) {
  const { id } = await toApproved(w, number);
  expect((await disburse(w, id, `k-${number}`)).authorise.status).toBe(201);
  const dues = await request(app).get(`/repayments/dues/${id}`).set(as(w.tokens.buyer));
  const r = await request(app).post("/repayments").set(as(w.tokens.buyer)).send({ invoiceId: id, amount: dues.body.principal, utr: `UTR-${number}` });
  expect(r.status).toBe(201);
  return id;
}

describe("repayment history", () => {
  it("lists repayments for the buyer and the supplier, and nobody else's", async () => {
    await repaid("R-1");
    const buyer = await request(app).get("/repayments").set(as(w.tokens.buyer));
    expect(buyer.body).toHaveLength(1);
    expect(buyer.body[0]).toMatchObject({ number: "R-1", utr: "UTR-R-1", buyer: "Tata Motors" });
    expect((await request(app).get("/repayments").set(as(w.tokens.supplier))).body).toHaveLength(1);
    expect((await request(app).get("/repayments").set(as(w.tokens.supplier2))).body).toHaveLength(0);
    expect((await request(app).get("/repayments").set(as(w.tokens.risk1))).status).toBe(403);
  });
});

describe("decision history", () => {
  it("shows an approver what they approved and an analyst what they recommended", async () => {
    const { id } = await toApproved(w, "H-1");
    const approved = await request(app).get("/approvals/history?view=approved").set(as(w.tokens.approver));
    expect(approved.body).toHaveLength(1);
    expect(approved.body[0]).toMatchObject({ number: "H-1", status: "APPROVED", remarks: "approved", recommendedBy: "analyst" });
    expect(approved.body[0].rate).toBeGreaterThan(0);
    const mine = await request(app).get("/approvals/history?view=recommendations").set(as(w.tokens.analyst));
    expect(mine.body.map((r: any) => r.id)).toEqual([id]);
    expect((await request(app).get("/approvals/history?view=rejected").set(as(w.tokens.approver))).body).toHaveLength(0);
  });

  it("lists rejections made by the approver, not engine rejections", async () => {
    const id = (await newInvoice(w, "H-2")).body._id;
    await request(app).post(`/invoices/${id}/submit`).set(as(w.tokens.supplier));
    await request(app).post(`/invoices/${id}/confirm`).set(as(w.tokens.buyer));
    await request(app).post(`/invoices/${id}/financing-requests`).set(as(w.tokens.supplier)).send({});
    await request(app).post(`/approvals/${id}/recommend`).set(as(w.tokens.analyst)).send({ recommendation: "REJECT", notes: "too risky" });
    await request(app).post(`/approvals/${id}/decision`).set(as(w.tokens.approver)).send({ decision: "REJECT", remarks: "history too short" });
    const rows = (await request(app).get("/approvals/history?view=rejected").set(as(w.tokens.approver))).body;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ number: "H-2", remarks: "history too short" });
  });

  it("is closed to other roles and unknown views", async () => {
    expect((await request(app).get("/approvals/history?view=approved").set(as(w.tokens.supplier))).status).toBe(403);
    expect((await request(app).get("/approvals/history?view=approved").set(as(w.tokens.analyst))).status).toBe(403);
    expect((await request(app).get("/approvals/history?view=all").set(as(w.tokens.approver))).status).toBe(400);
  });

  it("reports the approver's limit and the invoices above it", async () => {
    const id = (await newInvoice(w, "H-3", 900000)).body._id;
    await request(app).post(`/invoices/${id}/submit`).set(as(w.tokens.supplier));
    await request(app).post(`/invoices/${id}/confirm`).set(as(w.tokens.buyer));
    await request(app).post(`/invoices/${id}/financing-requests`).set(as(w.tokens.supplier)).send({});
    await request(app).post(`/approvals/${id}/recommend`).set(as(w.tokens.analyst)).send({ recommendation: "APPROVE", notes: "fine" });
    const r = await request(app).get("/approvals/limit").set(as(w.tokens.approver));
    expect(r.body.approvalLimit).toBe(500000 * 100);
    expect(r.body.above.map((x: any) => x.number)).toEqual(["H-3"]);
    expect((await request(app).get("/approvals/limit").set(as(w.tokens.analyst))).status).toBe(403);
  });
});

describe("program limits", () => {
  const patch = (body: object, token = w?.tokens.risk1) => request(app).patch(`/programs/${w.program._id}`).set(as(token)).send(body);

  it("lets risk change a limit and records it", async () => {
    const r = await patch({ sanctioned: 8000000 * 100, baseRate: 11.5 });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ sanctioned: 8000000 * 100, baseRate: 11.5 });
    const log = await AuditLog.findOne({ action: "program.update" }).lean();
    expect((log!.before as any).sanctioned).toBe(5000000 * 100);
  });

  it("refuses a limit below what is already outstanding", async () => {
    await toApproved(w, "P-1");
    const used = (await Program.findById(w.program._id))!.outstanding;
    expect(used).toBeGreaterThan(0);
    const r = await patch({ sanctioned: used - 1 });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe("BELOW_OUTSTANDING");
    expect((await patch({ sanctioned: used })).status).toBe(200);
  });

  it("refuses empty or silly changes and other roles", async () => {
    expect((await patch({})).status).toBe(400);
    expect((await patch({ baseRate: 400 })).status).toBe(400);
    expect((await patch({ sanctioned: 1000 }, w.tokens.approver)).status).toBe(403);
  });
});

describe("master data, system and reports", () => {
  it("master data is masked and only for roles that need it", async () => {
    const r = await request(app).get("/master-data").set(as(w.tokens.ops));
    expect(r.status).toBe(200);
    const s = r.body.find((e: any) => e.legalName === "Sharma Components");
    expect(s).toMatchObject({ kind: "SUPPLIER", programs: 1, invoices: 0 });
    expect(s.pan).toBe("AB******4F");
    expect((await request(app).get("/master-data").set(as(w.tokens.supplier))).status).toBe(403);
  });

  it("system status is for admins, and the overdue check moves late invoices", async () => {
    const { id } = await toApproved(w, "S-1");
    await disburse(w, id, "s1");
    await Invoice.updateOne({ _id: id }, { dueDate: new Date(Date.now() - 3 * 86400000) });
    const before = await request(app).get("/system").set(as(w.tokens.admin));
    expect(before.body).toMatchObject({ environment: "test", database: "connected", overdueInvoices: 0, lastOverdueCheck: null });
    expect((await request(app).post("/system/overdue-check").set(as(w.tokens.admin))).body.moved).toBe(1);
    const after = await request(app).get("/system").set(as(w.tokens.admin));
    expect(after.body.overdueInvoices).toBe(1);
    expect(after.body.lastOverdueCheck.moved).toBe(1);
    expect((await request(app).get("/system").set(as(w.tokens.ops))).status).toBe(403);
    expect((await request(app).post("/system/overdue-check").set(as(w.tokens.ops))).status).toBe(403);
  });

  it("settlements list payouts and repayments that still wait for a bank statement", async () => {
    await repaid("T-1");
    const r = await request(app).get("/reports/settlements").set(as(w.tokens.accounts));
    expect(r.status).toBe(200);
    expect(r.body.rows.map((x: any) => x.kind).sort()).toEqual(["PAYOUT", "REPAYMENT"]);
    expect(r.body.summary).toMatchObject({ total: 2, matched: 0, waiting: 2 });
    expect((await request(app).get("/reports/settlements").set(as(w.tokens.supplier))).status).toBe(403);
  });

  it("tax summary adds fees by month and works out GST on them", async () => {
    const empty = await request(app).get("/reports/tax").set(as(w.tokens.accounts));
    expect(empty.body.rows).toEqual([]);
    const { id } = await toApproved(w, "G-1");
    await disburse(w, id, "g1");
    const r = await request(app).get("/reports/tax").set(as(w.tokens.accounts));
    expect(r.body.rows).toHaveLength(1);
    expect(r.body.rows[0].invoices).toBe(1);
    expect(r.body.rows[0].gstOnFees).toBe(Math.round(r.body.rows[0].fees * 0.18));
    expect(r.body.totals.fees).toBe(r.body.rows[0].fees);
    expect((await request(app).get("/reports/tax").set(as(w.tokens.supplier))).status).toBe(403);
  });
});

describe("changing a supplier's bank account", () => {
  const bank = (token: string, id: unknown, bankAccount: string) =>
    request(app).patch(`/entities/${id}/bank`).set(as(token)).send({ bankAccount });

  it("is for operations only, and the account number must be digits", async () => {
    expect((await bank(w.tokens.supplier, w.supplier._id, "123456789012")).status).toBe(403);
    expect((await bank(w.tokens.analyst, w.supplier._id, "123456789012")).status).toBe(403);
    expect((await bank(w.tokens.ops, w.supplier._id, "12AB")).status).toBe(400);
    expect((await bank(w.tokens.ops, w.buyer._id, "123456789012")).status).toBe(400);
  });

  it("masks the account, audits the change and puts the supplier back under review", async () => {
    const r = await bank(w.tokens.ops, w.supplier._id, "123456789012");
    expect(r.status).toBe(200);
    expect(r.body.bankAccount).toBe("12********12");
    expect(r.body.kycStatus).toBe("UNDER_REVIEW");
    expect(JSON.stringify(await AuditLog.find({ action: "entity.bank" }).lean())).not.toContain("123456789012");
    expect((await bank(w.tokens.ops, w.supplier._id, "123456789012")).status).toBe(400);
  });

  it("holds a payout until the supplier is verified again, then lets it through", async () => {
    const { id } = await toApproved(w, "B-1");
    expect((await bank(w.tokens.ops, w.supplier._id, "123456789012")).status).toBe(200);
    const held = await disburse(w, id, "k-b1");
    expect(held.authorise.status).toBe(409);
    expect(held.authorise.body.code).toBe("KYC_NOT_VERIFIED");
    expect((await request(app).patch(`/entities/${w.supplier._id}/kyc`).set(as(w.tokens.analyst)).send({ status: "VERIFIED" })).status).toBe(200);
    const paid = await request(app).post(`/disbursements/${held.init.body.disbursement._id}/authorise`).set(as(w.tokens.finance2)).set("Idempotency-Key", "k-b1-again");
    expect(paid.status).toBe(201);
  });

  it("lets a payout that the bank refused go out after the account is corrected", async () => {
    await Entity.updateOne({ _id: w.supplier._id }, { $set: { bankAccount: "60200345670000" } });
    const { id } = await toApproved(w, "B-2");
    const refused = await disburse(w, id, "k-b2");
    expect(refused.authorise.status).toBe(502);
    expect((await bank(w.tokens.ops, w.supplier._id, "50100234567891")).status).toBe(200);
    await request(app).patch(`/entities/${w.supplier._id}/kyc`).set(as(w.tokens.analyst)).send({ status: "VERIFIED" });
    const again = await disburse(w, id, "k-b2-retry");
    expect(again.authorise.status).toBe(201);
  });
});
