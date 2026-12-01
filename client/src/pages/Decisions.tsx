import { Link } from 'react-router-dom'
import { http } from '../api/http'
import type { DecisionRow } from '../api/types'
import DataTable from '../components/DataTable'
import KpiRow from '../components/KpiRow'
import PageHeader from '../components/PageHeader'
import { Async, useRequest } from '../components/RequestState'
import StatusPill from '../components/StatusPill'
import { money, shortDate } from '../lib/format'
import { statusKind, statusLabel } from '../lib/invoiceStatus'

type View = 'recommendations' | 'approved' | 'rejected'

const COPY: Record<View, { title: string; subtitle: string; empty: string; remarks: string }> = {
  recommendations: { title: 'Decisions', subtitle: 'Invoices you recommended, and what the approver decided.', empty: 'You have not recommended any invoice yet.', remarks: 'Outcome' },
  approved: { title: 'Approved', subtitle: 'Invoices you approved, with your remarks.', empty: 'You have not approved any invoice yet.', remarks: 'Your remarks' },
  rejected: { title: 'Rejected', subtitle: 'Invoices you rejected, with your reasons.', empty: 'You have not rejected any invoice yet.', remarks: 'Your reasons' },
}

// one screen for the analyst's recommendations and the approver's approved and rejected lists
export default function Decisions({ view }: { view: View }) {
  const copy = COPY[view]
  const req = useRequest(() => http<DecisionRow[]>(`/approvals/history?view=${view}`), view)
  return (
    <>
      <PageHeader title={copy.title} subtitle={copy.subtitle} />
      <Async req={req}>
        {(rows) => (
          <>
            <KpiRow
              items={[
                { label: 'Invoices', value: String(rows.length), sub: 'In this list', trend: 'Most recent first' },
                { label: 'Total value', value: money(rows.reduce((s, r) => s + r.amount, 0)), sub: 'Invoice amounts', trend: 'Before any advance' },
                { label: 'Financed', value: money(rows.reduce((s, r) => s + (r.financedAmount ?? 0), 0)), sub: 'Advances in this list', trend: 'What the engine allowed' },
              ]}
            />
            <DataTable
              title={copy.title}
              columns={[
                { key: 'number', header: 'Invoice', render: (r) => <Link to={`/invoices/${r.id}`} className="font-bold text-violet">{r.number}</Link> },
                { key: 'parties', header: 'Supplier / buyer', render: (r) => <span>{r.supplier}<span className="block text-xs text-muted">{r.buyer}</span></span> },
                { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="whitespace-nowrap">{money(r.amount)}</span> },
                { key: 'rate', header: 'Engine rate', align: 'right', render: (r) => (r.rate !== undefined ? `${r.rate}%` : '-') },
                { key: 'status', header: 'Status', render: (r) => <StatusPill kind={statusKind(r.status)}>{statusLabel(r.status)}</StatusPill> },
                { key: 'remarks', header: copy.remarks, render: (r) => <span>{r.remarks ?? (view === 'recommendations' ? 'Waiting for the approver' : '-')}{r.decidedAt && <span className="block text-xs text-muted">{shortDate(r.decidedAt)}</span>}</span> },
                ...(view === 'recommendations' ? [{ key: 'rec', header: 'You said', render: (r: DecisionRow) => r.recommendation === 'REJECT' ? 'Reject' : 'Approve' }] : []),
              ]}
              rows={rows}
              rowKey={(r) => r.id}
              empty={copy.empty}
            />
          </>
        )}
      </Async>
    </>
  )
}
