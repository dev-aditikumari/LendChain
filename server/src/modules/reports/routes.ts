import { Router } from "express";
import { Disbursement, Invoice, LedgerEntry, Repayment, StatementLine } from "../../models";
import { authenticate, check } from "../../middleware/auth";

export const reportsRouter = Router();
reportsRouter.use(authenticate);

const GST_ON_FEES_PERCENT = 18;

// every payout and repayment with whether a bank statement line has been matched to it
reportsRouter.get("/reports/settlements", async (req, res) => {
  check(req, "reconciliation:read", {});
  const [payouts, repayments] = await Promise.all([
    Disbursement.find({ status: "SUCCESS" }).sort({ disbursedOn: -1 }).limit(100).populate("invoiceId", "number").lean(),
    Repayment.find().sort({ createdAt: -1 }).limit(100).populate("invoiceId", "number").lean(),
  ]);
  const cash = await LedgerEntry.find({ reference: { $in: repayments.map((r: any) => r.utr) } }).select("txId reference").lean();
  const txOfUtr = new Map(cash.map((c) => [c.reference, c.txId]));
  const lines = await StatementLine.find({ status: "MATCHED" }).select("matchedTxId date").lean();
  const matched = new Map(lines.map((l) => [l.matchedTxId, l.date]));

  const rows = [
    ...payouts.map((d: any) => ({
      id: String(d._id), kind: "PAYOUT" as const, date: d.disbursedOn, invoiceId: d.invoiceId?._id, number: d.invoiceId?.number,
      reference: d.reference, amount: d.net ?? d.amount, matchedOn: matched.get(String(d._id)) ?? null,
    })),
    ...repayments.map((r: any) => ({
      id: String(r._id), kind: "REPAYMENT" as const, date: r.createdAt, invoiceId: r.invoiceId?._id, number: r.invoiceId?.number,
      reference: r.utr, amount: r.amount, matchedOn: matched.get(txOfUtr.get(r.utr) ?? "") ?? null,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const waiting = rows.filter((r) => !r.matchedOn);
  res.json({
    rows,
    summary: { total: rows.length, matched: rows.length - waiting.length, waiting: waiting.length, waitingAmount: waiting.reduce((s, r) => s + r.amount, 0) },
  });
});

// fees and GST by month of payout. The GST on fees is worked out here; no journal is posted for it.
reportsRouter.get("/reports/tax", async (req, res) => {
  check(req, "ledger:read", {});
  const paid = await Disbursement.find({ status: "SUCCESS", disbursedOn: { $exists: true } }).select("invoiceId fee upfrontInterest amount disbursedOn").lean();
  const invoices = new Map((await Invoice.find({ _id: { $in: paid.map((d) => d.invoiceId) } }).select("gst amount").lean()).map((i) => [String(i._id), i]));
  const months = new Map<string, { month: string; invoices: number; invoiceAmount: number; invoiceGst: number; fees: number; interest: number }>();
  for (const d of paid) {
    const t = new Date(d.disbursedOn!);
    const key = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
    const m = months.get(key) ?? { month: key, invoices: 0, invoiceAmount: 0, invoiceGst: 0, fees: 0, interest: 0 };
    const inv = invoices.get(String(d.invoiceId));
    m.invoices += 1;
    m.invoiceAmount += inv?.amount ?? 0;
    m.invoiceGst += inv?.gst ?? 0;
    m.fees += d.fee ?? 0;
    m.interest += d.upfrontInterest ?? 0;
    months.set(key, m);
  }
  const rows = [...months.values()].sort((a, b) => b.month.localeCompare(a.month)).map((m) => ({ ...m, gstOnFees: Math.round((m.fees * GST_ON_FEES_PERCENT) / 100) }));
  const sum = (k: "fees" | "gstOnFees" | "invoiceGst" | "interest") => rows.reduce((s, r) => s + r[k], 0);
  res.json({ gstRatePercent: GST_ON_FEES_PERCENT, rows, totals: { fees: sum("fees"), gstOnFees: sum("gstOnFees"), invoiceGst: sum("invoiceGst"), interest: sum("interest") } });
});
