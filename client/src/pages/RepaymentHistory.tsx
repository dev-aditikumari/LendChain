import { Link } from 'react-router-dom'
import { http } from '../api/http'
import type { RepaymentRow } from '../api/types'
import DataTable from '../components/DataTable'
import KpiRow from '../components/KpiRow'
import PageHeader from '../components/PageHeader'
import { Async, useRequest } from '../components/RequestState'
import { dateTime, money } from '../lib/format'

const load = () => http<RepaymentRow[]>('/repayments')

export default function RepaymentHistory() {
  const req = useRequest(load)
  return (
    <>
      <PageHeader title="Repayments" subtitle="Every repayment made against a financed invoice. To pay one, open Payables." />
      <Async req={req}>
        {(rows) => {
          const total = rows.reduce((s, r) => s + r.amount, 0)
          const penal = rows.reduce((s, r) => s + (r.allocation?.penal ?? 0), 0)
          return (
            <>
              <KpiRow
                items={[
                  { label: 'Repayments', value: String(rows.length), sub: 'Recorded so far', trend: 'Newest first' },
                  { label: 'Total repaid', value: money(total), sub: 'Across all invoices', trend: 'Principal and penal interest' },
                  { label: 'Penal interest paid', value: money(penal), sub: penal ? 'For paying after the due date' : 'None, all on time', trend: 'Charged per day late' },
                ]}
              />
              <DataTable
                title="Repayment history"
                columns={[
                  { key: 'at', header: 'When', render: (r) => dateTime(r.at) },
                  { key: 'number', header: 'Invoice', render: (r) => <Link to={`/invoices/${r.invoiceId}`} className="font-bold text-violet">{r.number}</Link> },
                  { key: 'utr', header: 'Bank reference (UTR)' },
                  { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="whitespace-nowrap">{money(r.amount)}</span> },
                  { key: 'principal', header: 'Principal', align: 'right', render: (r) => money(r.allocation?.principal ?? 0) },
                  { key: 'penal', header: 'Penal', align: 'right', render: (r) => money(r.allocation?.penal ?? 0) },
                  { key: 'by', header: 'Recorded by' },
                ]}
                rows={rows}
                rowKey={(r) => r.id}
                empty="No repayment has been made yet."
              />
            </>
          )
        }}
      </Async>
    </>
  )
}
