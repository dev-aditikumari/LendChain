import type { IncomingMessage, ServerResponse } from "node:http";
import mongoose from "mongoose";
import { createApp } from "./app";
import { config } from "./config";
import { ensureDemoData } from "./bootstrap";

// One connection is kept for as long as the function instance stays warm. A failed attempt is not
// remembered, so the next request tries again instead of failing until the instance is replaced.
let ready: Promise<void> | null = null;

function connect(): Promise<void> {
  ready ??= (async () => {
    await mongoose.connect(config.mongoUri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    await ensureDemoData({ enabled: config.seedOnEmpty, password: config.demoPassword ?? "Demo@1234" });
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

const app = createApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await connect();
  } catch (e) {
    console.error("database connection failed", e);
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The database is not reachable" }));
    return;
  }
  (app as unknown as (req: IncomingMessage, res: ServerResponse) => void)(req, res);
}
