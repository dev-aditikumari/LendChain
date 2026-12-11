// Runs the built Vercel entry (api/index.mjs) in production mode against a temporary database and
// checks health, sign-in, CORS and the cron route. Run `npm run build` first.
import http from "node:http";
import { MongoMemoryReplSet } from "mongodb-memory-server";
const repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
const rnd = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
Object.assign(process.env, {
  NODE_ENV: "production", MONGO_URI: repl.getUri(), JWT_SECRET: rnd(), BANK_WEBHOOK_SECRET: rnd(),
  CLIENT_URL: "https://lendchain-app.vercel.app", DEMO_PASSWORD: "Demo@1234", CRON_SECRET: rnd(),
});
const { default: handler } = await import("../api/index.mjs");
const server = http.createServer(handler).listen(5055);
const base = "http://localhost:5055";
const j = async (path, init) => { const r = await fetch(base + path, init); return [r.status, await r.text().then((t) => t.slice(0, 120))]; };
console.log("health          ", await j("/health"));
console.log("login (wrong)   ", await j("/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "supplier@lendchain.test", password: "nope" }) }));
const ok = await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://lendchain-app.vercel.app" }, body: JSON.stringify({ email: "supplier@lendchain.test", password: "Demo@1234" }) });
const body = await ok.json();
console.log("login (demo)    ", ok.status, "token:", !!body.token, "cors:", ok.headers.get("access-control-allow-origin"));
console.log("invoices        ", await j("/invoices?limit=2", { headers: { Authorization: `Bearer ${body.token}` } }));
const bad = await fetch(base + "/health", { headers: { Origin: "https://evil.example" } });
console.log("other origin    ", bad.headers.get("access-control-allow-origin"));
console.log("cron no secret  ", await j("/cron/daily"));
console.log("cron ok         ", await j("/cron/daily", { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } }));
console.log("cron again      ", await j("/cron/daily", { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } }));
server.close(); await repl.stop(); process.exit(0);
