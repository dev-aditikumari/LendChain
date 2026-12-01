import { useState } from 'react'
import { http } from '../api/http'
import type { SystemStatus } from '../api/types'
import Button from '../components/Button'
import Card from '../components/Card'
import KeyValueCard from '../components/KeyValueCard'
import { Grid } from '../components/KpiRow'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import { Async, ErrorMessage, useMutation, useRequest } from '../components/RequestState'
import { dateTime } from '../lib/format'

const load = () => http<SystemStatus>('/system')
const uptime = (s: number) => (s < 90 ? `${s} seconds` : s < 5400 ? `${Math.round(s / 60)} minutes` : `${Math.round(s / 3600)} hours`)

export default function Settings() {
  const req = useRequest(load)
  const m = useMutation()
  const [done, setDone] = useState('')
  const runCheck = async () => {
    setDone('')
    const r = await m.run(() => http<{ moved: number }>('/system/overdue-check', { body: {} }))
    if (r) { setDone(r.moved ? `${r.moved} invoice${r.moved === 1 ? ' was' : 's were'} moved to overdue.` : 'No invoice has passed its due date, so nothing changed.'); req.reload() }
  }
  return (
    <>
      <PageHeader title="Settings" subtitle="How the platform is running, and the jobs an admin can run by hand." />
      {done && <Notice kind="success">{done}</Notice>}
      {m.error != null && <ErrorMessage error={m.error} />}
      <Async req={req}>
        {(s) => (
          <>
            <Grid>
              <KeyValueCard
                title="Platform"
                rows={[
                  ['Environment', s.environment],
                  ['Database', s.database],
                  ['Running for', uptime(s.uptimeSeconds)],
                  ['Server version', s.node],
                  ['Demo data on first start', s.demoDataOnFirstStart ? 'On' : 'Off'],
                ]}
              />
              <KeyValueCard
                title="Sign-in rules"
                rows={[
                  ['Wrong passwords allowed', `${s.loginAttemptsBeforeBlock} in ${s.loginBlockMinutes} minutes`],
                  ['After that', 'The address is blocked for a while'],
                  ['Users', `${s.activeUsers} active of ${s.users}`],
                  ['Changing a role', 'Signs the person out'],
                ]}
              />
            </Grid>
            <Card title="Overdue check" action={<Button onClick={runCheck} disabled={m.busy}>{m.busy ? 'Running...' : 'Run it now'}</Button>}>
              <p className="m-0 text-muted">
                Moves invoices that were paid out and have passed their due date to Overdue, so they appear in collections.
                Last run: {s.lastOverdueCheck ? `${dateTime(s.lastOverdueCheck.at)}, ${s.lastOverdueCheck.moved} moved` : 'never from here'}.
                Interest accruals have their own page under Accounts{s.lastAccrual ? `; the last day accrued was ${s.lastAccrual.date}` : ''}.
              </p>
            </Card>
            <KeyValueCard
              title="Right now"
              rows={[
                ['Invoices on the platform', String(s.invoices)],
                ['Overdue invoices', String(s.overdueInvoices)],
                ['Open exceptions', String(s.openExceptions)],
              ]}
            />
          </>
        )}
      </Async>
    </>
  )
}
