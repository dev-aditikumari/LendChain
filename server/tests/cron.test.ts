import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app, disburse, resetDb, seedWorld, startDb, stopDb, toApproved } from "./helpers";
import { config, loadConfig } from "../src/config";
import { AccrualRun, Invoice } from "../src/models";

const SECRET = "cron-secret-for-tests-1234";
let w: Awaited<ReturnType<typeof seedWorld>>;

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await resetDb();
  w = await seedWorld();
});
afterEach(() => {
  config.cronSecret = "";
});

const call = (token?: string) => {
  const r = request(app).get("/cron/daily");
  return token ? r.set("Authorization", `Bearer ${token}`) : r;
};

describe("daily jobs for hosts without a running process", () => {
  it("is off unless a secret is configured", async () => {
    expect((await call(SECRET)).status).toBe(404);
  });

  it("refuses a missing or wrong secret", async () => {
    config.cronSecret = SECRET;
    expect((await call()).status).toBe(401);
    expect((await call("wrong")).status).toBe(401);
    expect((await call(SECRET + "x")).status).toBe(401);
  });

  it("moves late invoices to overdue and accrues the day once", async () => {
    config.cronSecret = SECRET;
    const { id } = await toApproved(w, "C-1");
    expect((await disburse(w, id, "c1")).authorise.status).toBe(201);
    await Invoice.updateOne({ _id: id }, { dueDate: new Date(Date.now() - 2 * 86400000) });

    const first = await call(SECRET);
    expect(first.status).toBe(200);
    expect(first.body.overdueMoved).toBe(1);
    expect(first.body.accrualAlreadyRun).toBe(false);
    expect((await Invoice.findById(id))!.status).toBe("OVERDUE");

    const second = await call(SECRET);
    expect(second.body.overdueMoved).toBe(0);
    expect(second.body.accrualAlreadyRun).toBe(true);
    expect(await AccrualRun.countDocuments()).toBe(1);
  });

  it("rejects a secret that is too short at start-up", () => {
    const env = { NODE_ENV: "development", CRON_SECRET: "short" } as NodeJS.ProcessEnv;
    expect(() => loadConfig(env)).toThrow(/CRON_SECRET/);
    expect(loadConfig({ NODE_ENV: "development" } as NodeJS.ProcessEnv).cronSecret).toBe("");
  });
});
