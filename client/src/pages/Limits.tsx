import { useState } from 'react'
import { http } from '../api/http'
import type { ApproverLimit, Program } from '../api/types'
import Button from '../components/Button'
import Card from '../components/Card'
import DataTable from '../components/DataTable'
import { Field } from '../components/Field'
import FormCard from '../components/FormCard'
import KpiRow from '../components/KpiRow'
import LimitBar from '../components/LimitBar'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import { Async, ErrorMessage, useMutation, useRequest } from '../components/RequestState'
import { useAuth } from '../auth/AuthContext'
import { money, toPaise } from '../lib/format'

const loadPrograms = () => http<Program[]>('/programs')

// approvers see their own limit and what sits above it; risk admins can change a program's limit
export default function Limits() {
  const { can } = useAuth()
  const canApprove = can('invoice:approve')
  const canEdit = can('program:manage')
  const programs = useRequest(loadPrograms)
  const mine = useRequest(() => (canApprove ? http<ApproverLimit>('/approvals/limit') : Promise.resolve(null)), String(canApprove))
  const m = useMutation()
  const [editing, setEditing] = useState<Program | null>(null)
  const [limit, setLimit] = useState('')
  const [tenure, setTenure] = useState('')
  const [rate, setRate] = useState('')
  const [done, setDone] = useState('')

  const start = (p: Program) => {
    setEditing(p); setLimit(String(p.sanctioned / 100)); setTenure(String(p.maxTenureDays)); setRate(String(p.baseRate)); setDone(''); m.clear()
  }
  const save = async () => {
    if (!editing) return
    const r = await m.run(() => http(`/programs/${editing._id}`, { method: 'PATCH', body: { sanctioned: toPaise(Number(limit)), maxTenureDays: Number(tenure), baseRate: Number(rate) } }))
    if (r !== undefined) { setDone(`Limit updated for ${editing.supplierName} / ${editing.buyerName}.`); setEditing(null); programs.reload() }
  }

  return (
    <>
      <PageHeader title="Limits" subtitle={canApprove ? 'Your approval limit and the limits on each program.' : 'The limit on each program and how much of it is used.'} />
      {canApprove && (
        <Async req={mine}>
          {(l) => l && (
            <>
              <KpiRow
                items={[
                  { label: 'Your approval limit', value: l.approvalLimit === null ? 'No limit' : money(l.approvalLimit), sub: 'Per invoice', trend: 'Above this, someone else must approve' },
                  { label: 'Waiting for a decision', value: String(l.waiting), sub: 'Recommended by an analyst', trend: 'Open your queue' },
                  { label: 'Above your limit', value: String(l.above.length), pill: l.above.length ? { text: 'Escalate', kind: 'warning' } : undefined, sub: l.above.length ? undefined : 'None', trend: 'You cannot approve these' },
                ]}
              />
              {l.above.length > 0 && (
                <Notice kind="warning">
                  These invoices are above your limit: {l.above.map((a) => `${a.number} (${money(a.amount)})`).join(', ')}.
                </Notice>
              )}
            </>
          )}
        </Async>
      )}
      {done && <Notice kind="success">{done}</Notice>}
      {m.error != null && <ErrorMessage error={m.error} />}
      {editing && (
        <FormCard
          title={`Change the limit: ${editing.supplierName} / ${editing.buyerName}`}
          onSubmit={save}
          buttons={<><Button type="submit" disabled={m.busy}>{m.busy ? 'Saving...' : 'Save'}</Button><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button></>}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Limit in rupees" type="number" min="1" required value={limit} onChange={(e) => setLimit(e.target.value)} hint={`Cannot be below ${money(editing.outstanding)}, which is already lent`} />
            <Field label="Longest tenure in days" type="number" min="1" max="365" required value={tenure} onChange={(e) => setTenure(e.target.value)} />
            <Field label="Base rate % a year" type="number" step="0.1" min="0" max="60" required value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
        </FormCard>
      )}
      <Async req={programs}>
        {(rows) => (
          <>
            <Card title="Program utilisation">
              {rows.length === 0 ? <p className="m-0 text-muted">No program has been set up yet.</p> : (
                <ul className="m-0 grid list-none gap-4 p-0">
                  {rows.map((p) => (
                    <li key={p._id}><LimitBar label={`${p.supplierName} / ${p.buyerName}`} used={p.outstanding} limit={p.sanctioned} valueText={`${money(p.outstanding)} of ${money(p.sanctioned)}`} /></li>
                  ))}
                </ul>
              )}
            </Card>
            <DataTable
              title="Program limits"
              columns={[
                { key: 'supplierName', header: 'Supplier' },
                { key: 'buyerName', header: 'Buyer' },
                { key: 'sanctioned', header: 'Limit', align: 'right', render: (r) => money(r.sanctioned) },
                { key: 'outstanding', header: 'Used', align: 'right', render: (r) => money(r.outstanding) },
                { key: 'free', header: 'Available', align: 'right', render: (r) => money(r.sanctioned - r.outstanding) },
                { key: 'terms', header: 'Terms', render: (r) => `${r.maxTenureDays} days, ${r.baseRate}%` },
                { key: 'act', header: 'Action', render: (r) => canEdit && <Button variant="row" onClick={() => start(r)}>Change limit</Button> },
              ]}
              rows={rows}
              rowKey={(r) => r._id}
              empty="No program has been set up yet."
            />
          </>
        )}
      </Async>
    </>
  )
}
