# LendChain

Supply chain finance platform. A supplier raises an invoice against a large buyer, the buyer confirms it, a rule engine scores and prices it, a credit officer approves it, finance disburses the money, and the buyer repays on the due date. Every step is role checked, audited and posted to a double-entry ledger.

Stack: Node.js, Express 5, TypeScript, MongoDB (Mongoose), React with Vite.

## LendChain explained simply

Imagine you bake cookies and sell them to a big shop. The shop says, "We will pay you in two months." But you need money today to buy more flour.

LendChain is the helper that fixes this.

1. **You write a bill.** It says, "The shop owes me 100 coins for cookies." That bill is called an invoice.
2. **The shop says yes.** It checks the bill and says, "Yes, we owe that."
3. **The helper does the sums.** A set of rules works out how risky it is and how much to charge. Charging a little is how the helper earns.
4. **A grown-up says okay.** One person checks the numbers and a second person says the final yes. Two people have to agree, so nobody can cheat alone.
5. **You get your coins today.** Almost all of them, minus a small fee. Two people are needed here as well: one asks for the money to be sent and another sends it.
6. **The shop pays back later.** When the two months are over, the shop pays the helper.
7. **If the shop is late,** a person called a collector phones them, writes down what was said, and checks again later.

Everything that happens is written in a notebook that nobody can rub out, and there is a diary of who did what and when. If someone makes a mistake, a new line is added to fix it. The old line stays.

### Who can do what

There are ten kinds of people, and each one can only press their own buttons.

| Person | What they do, in one line |
|---|---|
| Supplier | Writes the bill and asks for money early |
| Buyer | Says "yes, we owe it" and pays at the end |
| Analyst | Checks the bill and gives advice |
| Approver | Says the final yes or no |
| Finance Ops | Sends the money (one asks, a different one sends) |
| Operations | Fixes things that go wrong, like a refused payment |
| Accounts | Keeps the money notebook tidy and closes each month |
| Collections | Chases late payments |
| Risk Admin | Writes the rules that decide the price |
| Admin | Adds people and decides who can do what |

### Try it in one minute

1. Open the website. The sign-in page lists every demo login. Click a role and the email and password fill in by themselves.
2. Press **Sign in**.
3. Try **Collections** to see late bills, **Approver** to see what is waiting for a decision, or **Admin** to see the whole picture and the list of people.

The password for every demo account is shown on the sign-in page. There is no real money in this project. The bank is pretend.

### Words you might hear

- **Invoice:** a bill.
- **Ledger:** the notebook where every coin move is written down. Nothing can be rubbed out.
- **Ageing:** sorting late bills by how late they are.
- **Dual control:** two different people must agree before money moves.
- **Audit log:** the diary of who did what.

## Screenshots

Taken from the running app with the demo data. Each screen is shown for the role that uses it.

| | |
|---|---|
| ![Sign in](docs/screenshots/01-login.jpg) | ![Supplier dashboard](docs/screenshots/02-supplier-dashboard.jpg) |
| Sign in | Supplier dashboard: limit, financed amount and recent invoices |
| ![Invoices](docs/screenshots/03-invoices.jpg) | ![Buyer inbox](docs/screenshots/05-buyer-inbox.jpg) |
| Supplier invoice list | Buyer inbox: accept or dispute an invoice |
| ![Analyst queue](docs/screenshots/07-analyst-queue.jpg) | ![Payables](docs/screenshots/06-buyer-payables.jpg) |
| Analyst review queue | Buyer payables and repayment |

**Invoice detail with the engine trace.** Every decision stores the rule set version, the facts and each rule that fired.

![Invoice detail with engine trace](docs/screenshots/04-invoice-detail-engine-trace.jpg)

**Approver review.** The approver sees the engine result and the analyst recommendation. The server refuses an approval by the person who recommended it, or above their limit.

![Approver review](docs/screenshots/08-approver-review.jpg)

**Payouts with dual control.** One Finance Ops user queues a payout and a different one releases it.

![Payouts](docs/screenshots/09-payouts-dual-control.jpg)

**Rule engine.** Rule sets are versioned. A Risk Admin edits a draft and back-tests it against recent requests, and a second Risk Admin publishes it.

![Rule sets](docs/screenshots/10-rule-sets.jpg)
![Rule draft and back-test](docs/screenshots/11-rule-draft-backtest.jpg)
![Pricing grid](docs/screenshots/12-pricing-grid.jpg)

**Ledger and accounts.** Entries are append-only. The trial balance has no difference after every flow, interest taken at payout is earned day by day, and a month is closed by one accountant and signed off by another.

![Ledger](docs/screenshots/15-ledger.jpg)
![Trial balance](docs/screenshots/16-trial-balance.jpg)
![Accruals](docs/screenshots/17-accruals.jpg)
![Period close](docs/screenshots/18-period-close.jpg)

**Operations.** A payout the bank refuses goes to the exception queue and can be retried. Bank statements are uploaded as CSV and matched against the ledger.

![Exceptions](docs/screenshots/19-exceptions.jpg)
![Reconciliation](docs/screenshots/20-reconciliation.jpg)
![Payout monitor](docs/screenshots/21-payout-monitor.jpg)

**Collections and admin.** Overdue invoices are grouped by how late they are, and collectors log calls, emails and promises to pay. Admins manage users, and the overview is built from the real book.

![Ageing](docs/screenshots/22-ageing.jpg)
![Follow-ups](docs/screenshots/23-follow-ups.jpg)
![Portfolio overview](docs/screenshots/24-portfolio-overview.jpg)
![Users and roles](docs/screenshots/25-users-and-roles.jpg)

**Limits, master data and reports.** Approvers see their own limit and which invoices sit above it, and Risk Admins can change a program's limit (never below what is already lent). Operations sees the supplier and buyer records with PAN and bank numbers masked, and can change a supplier's bank account there. Doing so puts the supplier back under KYC review: an analyst has to verify it again before any payout to that supplier is released, which is how a payout the bank refused gets fixed and sent. Accounts sees which payouts and repayments are still waiting for a bank statement, and fees with the GST on them by month. Admins see how the platform is running and can run the overdue check by hand.

![Limits](docs/screenshots/30-limits.jpg)
![Master data](docs/screenshots/31-master-data.jpg)
![Settlements](docs/screenshots/32-settlements.jpg)
![Tax and GST](docs/screenshots/33-tax-gst.jpg)
![Settings](docs/screenshots/34-settings.jpg)
![Repayment history](docs/screenshots/35-repayment-history.jpg)
![Approved](docs/screenshots/36-approved.jpg)

**Audit log and access map.**

![Audit log](docs/screenshots/13-audit-log.jpg)
![Access map](docs/screenshots/14-access-map.jpg)

## Run locally

Needs Node 20.12 or newer.

```
cd server
npm install
npm run dev
```

With no `MONGO_URI` set, the server starts an in-memory MongoDB replica set and loads demo data. To use your own database or change a setting locally, copy `server/.env.example` to `server/.env`. Demo users are `supplier@`, `buyer@`, `analyst@`, `approver@`, `finance@`, `finance2@`, `ops@` (Operations), `accounts@`, `accounts2@`, `collections@`, `risk1@`, `risk2@` and `admin@` `lendchain.test`, all with the password `Demo@1234` on a local database. A hosted database uses the `DEMO_PASSWORD` you set.

```
cd client
npm install
npm run dev
```

The client expects the API at `http://localhost:5000` (override with `VITE_API_URL`).

## Client

React 19, Vite, TypeScript and Tailwind. Start the server first, then:

```
cd client
npm install
npm run dev
```

The dev server forwards `/api/*` to the API at `http://localhost:5000`. Set `API_TARGET` to point the proxy somewhere else, or `VITE_API_URL` to call an API directly.

Sign-in and the invoice flow use the real API: onboarding and KYC, programs, invoices, financing, buyer confirm or dispute, credit review, the two-step payout, repayment, notifications, rule sets (drafts, back-test, publish by a second reviewer) and the pricing grid, the ledger, trial balance, accruals and period close, exceptions, payout monitor and bank reconciliation, users and roles, access map and audit log. Collections ageing and the admin overview still show sample data from `src/data/sample.ts` and are marked "Sample data" in the page title.

Demo logins (password `Demo@1234`). The server has no second sign-in step yet.

| Role | Email |
|---|---|
| Supplier | `supplier@lendchain.test` |
| Buyer | `buyer@lendchain.test` |
| Analyst | `analyst@lendchain.test` |
| Approver | `approver@lendchain.test` |
| Finance Ops | `finance@lendchain.test` |
| Operations | `ops@lendchain.test` |
| Accounts | `accounts@lendchain.test` and `accounts2@lendchain.test` (period close needs two) |
| Collections | `collections@lendchain.test` |
| Risk Admin | `risk1@lendchain.test` |
| Admin | `admin@lendchain.test` |

Menus, routes and buttons follow the permission list the server returns at login. `src/lib/access.ts` holds the one small mapping from permission keys to the sections a role sees in full or read-only. These checks only change what the UI shows. They are not security: the server must enforce every permission and every maker-checker rule itself, whatever the client hides.

## Deploy

The API and the client deploy separately: MongoDB Atlas for the database, Render or Railway for the API, Vercel or Netlify for the web app. The API can also run on Vercel as a function (section 2b). Nothing below needs a paid plan. The values are what the app needs; the hosts' dashboards change their wording from time to time.

### Environment variables

API (`server/.env.example` lists them all with comments):

| Variable | Required in production | Value |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `MONGO_URI` | yes | Atlas connection string, for example `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/lendchain?retryWrites=true&w=majority` |
| `JWT_SECRET` | yes | at least 32 random characters, from `openssl rand -hex 32` |
| `BANK_WEBHOOK_SECRET` | yes | at least 16 random characters, from `openssl rand -hex 16` |
| `CLIENT_URL` | yes | the web app's address, for example `https://lendchain-app.vercel.app`. Several can be separated by commas. No wildcard, no trailing slash, https |
| `DEMO_PASSWORD` | when `SEED_ON_EMPTY` is on | password for the demo users, at least 8 characters |
| `SEED_ON_EMPTY` | no | `true` (default) loads the demo data when the database has no users. Set `false` for an empty database |
| `CRON_SECRET` | only on Vercel | at least 16 random characters. A scheduler calls `GET /cron/daily` with it; without it the route is off |
| `PORT` | no | the host sets it |
| `TRUST_PROXY` | no | number of proxies in front of the API, default `1` in production |

The API will not start in production if a required value is missing or weak. It prints every problem at once and exits.

Client:

| Variable | Value |
|---|---|
| `VITE_API_URL` | the API's address, for example `https://lendchain-api.onrender.com`, with no trailing slash. It is read when the client is built, so change it and redeploy |
| `VITE_DEMO_PASSWORD` | the demo password to show on the sign-in page, so visitors can log in without asking. Set it to the same value as `DEMO_PASSWORD` on the API. Left empty it shows `Demo@1234` |

### 1. MongoDB Atlas

1. Create a free cluster. Atlas clusters are replica sets, which payouts need because they use transactions.
2. Database Access: add a user with a strong password and the `readWrite` role on the `lendchain` database.
3. Network Access: allow the host to connect. Render and Railway free services have no fixed address, so this means `0.0.0.0/0`. Keep the database password strong and never reuse it.
4. Connect, then choose Drivers and copy the connection string. Put the user, password and the database name `lendchain` into it. That is `MONGO_URI`.

### 2. API on Render (or Railway)

| Setting | Value |
|---|---|
| Root directory | `server` |
| Build command | `npm install --include=dev && npm run build` |
| Start command | `npm start` |
| Health check path | `/health` |
| Environment | the API variables above |

`--include=dev` is there because the build uses TypeScript, which is a dev dependency. Both hosts accept the same settings: on Railway, set the root directory and the build and start commands in the service settings and add the variables in the Variables tab.

On first start with an empty database the API loads the demo users and data and logs `demo data: seeded`. Later starts log `demo data: users-exist` and leave the data alone. Run one instance: the demo load is guarded against two instances starting together, but the scheduled jobs are written for a single process.

### 2b. API on Vercel

Create a second Vercel project from the same repository, with these settings:

| Setting | Value |
|---|---|
| Root directory | `server` |
| Framework preset | Other |
| Build command | `npm run build` (from `server/vercel.json`) |
| Environment | the API variables above, plus `CRON_SECRET`, with `SEED_ON_EMPTY` set to `false` |

`server/api/index.mjs` is the function. It loads the compiled server, keeps one database connection while the instance is warm, and `vercel.json` sends every path to it. A Vercel cron entry calls `/cron/daily` once a day at 01:30 UTC; that route moves late invoices to overdue and accrues the day's interest, and running it twice changes nothing.

Load the demo data once from your machine, because a function should not spend its first request seeding:

```
cd server
MONGO_URI="<your Atlas string>" DEMO_PASSWORD="<the demo password>" npm run reset-demo -- --yes
```

To check the Vercel entry point without deploying, run `npm run build` and then `npm run check:serverless` in `server`. It starts the built function against a temporary database in production mode and checks health, sign-in, CORS and the cron route.

### 3. Client on Vercel (or Netlify)

| Setting | Vercel | Netlify |
|---|---|---|
| Root / base directory | `client` | `client` |
| Build command | `npm run build` | `npm run build` (from `netlify.toml`) |
| Output directory | `dist` | `dist` (from `netlify.toml`) |
| Environment | `VITE_API_URL`, `VITE_DEMO_PASSWORD` | `VITE_API_URL`, `VITE_DEMO_PASSWORD` |

`client/vercel.json` and `client/netlify.toml` send every path to `index.html`, so a page can be opened or refreshed on any route. If `VITE_API_URL` is missing the build prints a warning, because the app would then call `/api` on its own address.

### 4. Connect them

The two sides need each other's address, so go in this order: Atlas, then the API (set `CLIENT_URL` to the address you expect for the client), then the client with `VITE_API_URL` set to the API's address. If the client's address turned out different, correct `CLIENT_URL` on the API and redeploy it. The API answers browsers only from the origins in `CLIENT_URL`.

Check it: `https://<api>/health` should return `{"ok":true,"db":"up",...}`, and the demo logins work on the client with `DEMO_PASSWORD`. The sign-in page shows the logins and the password, and a GitHub link sits in the corner of every page.

### Resetting the demo

To wipe the database and load a clean copy of the demo data, run this with the same environment variables the API uses (from your machine with `MONGO_URI` set, or in the host's shell):

```
cd server
npm run reset-demo -- --yes
```

Without `--yes` it only says which database it would wipe and stops.

### Things to know

- Free hosts put an idle API to sleep. The overdue and accrual jobs run inside the API process, so they only run while it is awake. Accruals can be run for any finished day from the Accruals screen, and running a day twice posts nothing, so a missed day is easy to make up.
- Sign-in attempts are limited to 10 failures per 15 minutes per address, on top of the five-failure account lock. On Vercel each running instance keeps its own count, so the limit is looser there.
- On Vercel the first request after a quiet spell is slower while the function starts and connects to the database.
- The bank in this project is a mock. `BANK_WEBHOOK_SECRET` signs calls to `POST /webhooks/bank`; a real bank integration would need its own signing scheme.
- Running the built API on your machine: `cd server && npm run build`, then set the production variables and run `npm start`.

## Tests

```
cd server
npm test
```

Covers the rule engine, ledger, state machine, permission policy and the main workflow rules: supplier scoping, maker-checker, idempotent disbursement, balanced ledger, reproducible decisions and the concurrent limit check.

To run the whole invoice flow (draft to repaid, plus an overdue invoice, an escalation above the approver's limit, dual control and the audit log) against a fresh in-memory server:

```
cd server
npm run e2e
```

## Design notes

- Money is stored as integer paise.
- The ledger is append-only (updates and deletes are refused). Every transaction must balance, and the trial balance also checks each transaction on its own.
- Interest taken at payout is booked as unearned interest and moved to income one day at a time. A day can only be accrued once (its run record is unique and is written in the same transaction as the postings), and what is left is released when the invoice is repaid.
- A period is a calendar month. One accountant requests the close, a different one signs it off, and the month must have ended with a balanced trial balance. After that nothing can be posted into it: corrections are reversal entries dated in the open period.
- Payouts go through a mock bank that refuses accounts ending in `0000` (the seeded Rao Textiles account is one, so a failed payout can be shown). A refusal marks the payout failed, leaves the invoice approved, and creates an exception. Retrying queues a new payout that a different person still has to authorise.
- The bank webhook (`POST /webhooks/bank`) checks an HMAC signature over the raw body with `BANK_WEBHOOK_SECRET`. A bad signature, an unreadable body or an unknown payout reference becomes an exception instead of being trusted.
- Reconciliation takes a CSV (`date,reference,description,debit,credit`). A line matches a ledger cash entry by reference and amount, or by amount and date when there is a single candidate, and no entry is matched twice. A demo statement with a few deliberate differences can be generated from the ledger.
- An invoice becomes overdue when its due date passes. Ageing buckets are 0-30, 31-60, 61-90 and 90+ days past due, worked out from the due date each time the screen loads. A follow-up is a call, email, visit or note on an overdue invoice, with an optional promise to pay and a date to look again; it stays open until someone marks it done.
- Notifications are the invoice events a person is allowed to see. The bell counts events by other people since the person last opened the page.
- Changing a user's role, deactivating them or resetting their password also ends their current sessions. Nobody can change their own role or deactivate themselves.
- The portfolio overview (outstanding, disbursed this month, overdue rate, yield, six-month chart, status mix, largest programs and funnel) is calculated from invoices, payouts and programs when the page loads.
- Every menu item opens a working screen. The demo data has an invoice at each stage (submitted, disputed, confirmed, waiting for the analyst, waiting for the approver, approved, queued for payout, rejected), so each role has something in its queue on first sign-in.
- A program limit can be changed by a Risk Admin, but not below what is already outstanding. The check is part of the same database update, so a payout reserved at the same moment cannot slip past it. Each change is audited with the old and new values.
- Settlements join payouts and repayments to bank statement lines through the ledger transaction id, so a line only counts as matched once reconciliation has matched it.
- GST on fees is worked out from the fees in each payout at 18% when the Tax & GST screen loads. It is a report, not a journal: nothing is posted to the ledger for it.
- The overdue check can be run from Settings. It is the same job that moves paid-out invoices past their due date to overdue.
- The rule engine is a pure module. Rules live in the database as JSON and are versioned; every evaluation stores the rule set version, the facts and the full trace.
- Program limits are reserved with a single conditional update so parallel requests cannot go over the limit.
- Disbursement, ledger posting and the status change run in one MongoDB transaction.
