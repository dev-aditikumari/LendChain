import { useState } from 'react'
import { Link } from 'react-router-dom'
import { http } from '../api/http'
import type { Settlements as Data } from '../api/types'
import Button from '../components/Button'
import DataTable from '../components/DataTable'
import KpiRow from '../components/KpiRow'
import PageHeader from '../components/PageHeader'
import { Async, useRequest } from '../components/RequestState'
import StatusPill from '../components/StatusPill'
import { money, shortDate } from '../lib/format'

const load = () => http<Data>('/reports/settlements')

export default function Settlements() {
  const req = useRequest(load)
  const [tab, setTab] = useState<'ALL' | 'WAITING' | 'MATCHED'>('ALL')
  return (
    <>
      <PageHeader title="Settlements" subtitle="Every payout and repayment, and whether a bank statement line has been matched to it." />
      <Async req={req}>
        {({ rows, summary }) => {
          const shown = rows.filter((r) => tab === 'ALL' || (tab === 'MATCHED' ? r.matchedOn : !r.matchedOn))
          return (
            <>
              <KpiRow
                items={[
                  { label: 'Movements', value: String(summary.total), sub: 'Payouts and repayments', trend: 'Latest 100 of each' },
                  { label: 'Matched', value: String(summary.matched), pill: { text: 'Settled', kind: 'success' }, trend: 'Seen on a bank statement' },
                  { label: 'Waiting', value: String(summary.waiting), pill: summary.waiting ? { text: 'Upload a statement', kind: 'warning' } : undefined, sub: summary.waiting ? undefined : 'Nothing waiting', trend: 'Not yet on a statement' },
                  { label: 'Amount waiting', value: money(summary.waitingAmount), sub: 'Payouts and repayments', trend: 'Operations matches these' },
                ]}
              />
              <div role="tablist" className="flex flex-wrap gap-2">
                {([['ALL', `All (${summary.total})`], ['WAITING', `Waiting (${summary.waiting})`], ['MATCHED', `Matched (${summary.matched})`]] as const).map(([t, label]) => (
                  <Button key={t} variant={tab === t ? 'primary' : 'secondary'} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{label}</Button>
                ))}
              </div>
              <DataTable
                title="Settlement status"
                columns={[
                  { key: 'date', header: 'Date', render: (r) => shortDate(r.date) },
                  { key: 'kind', header: 'Type', render: (r) => (r.kind === 'PAYOUT' ? 'Payout to supplier' : 'Repayment from buyer') },
                  { key: 'number', header: 'Invoice', render: (r) => (r.invoiceId ? <Link to={`/invoices/${r.invoiceId}`} className="font-bold text-violet">{r.number}</Link> : '-') },
                  { key: 'reference', header: 'Bank reference', render: (r) => <span className="font-mono text-sm">{r.reference ?? '-'}</span> },
                  { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="whitespace-nowrap">{(r.kind === 'PAYOUT' ? '-' : '+') + money(r.amount)}</span> },
                  { key: 'status', header: 'Status', render: (r) => (r.matchedOn ? <StatusPill kind="success">{`Matched ${shortDate(r.matchedOn)}`}</StatusPill> : <StatusPill kind="warning">Waiting for statement</StatusPill>) },
                ]}
                rows={shown}
                rowKey={(r) => `${r.kind}-${r.id}`}
                empty="Nothing here."
              />
            </>
          )
        }}
      </Async>
    </>
  )
}
