import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { config } from "../../config";
import { markOverdue } from "../repayments/overdue";
import { runAccruals, yesterday } from "../ledger/accruals";

export const cronRouter = Router();

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// The daily jobs, for hosts that cannot keep a process running. A scheduler calls this with
// "Authorization: Bearer <CRON_SECRET>". Running it twice in a day changes nothing the second time.
cronRouter.get("/daily", async (req, res) => {
  if (!config.cronSecret) return res.status(404).json({ error: "Not found" });
  const given = (req.header("authorization") ?? "").replace(/^Bearer /i, "");
  if (!same(given, config.cronSecret)) return res.status(401).json({ error: "Not allowed" });

  const overdue = await markOverdue();
  const r = await runAccruals(yesterday(), undefined, "SCHEDULE");
  res.json({ overdueMoved: overdue, accrualDate: r.date, accrualAlreadyRun: !!r.alreadyRun, accruedPayouts: r.alreadyRun ? 0 : r.count });
});
