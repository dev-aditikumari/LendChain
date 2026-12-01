import { http } from '../api/http'
import type { TaxSummary } from '../api/types'
import DataTable from '../components/DataTable'
import KpiRow from '../components/KpiRow'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import { Async, useRequest } from '../components/RequestState'
import { money } from '../lib/format'

const load = () => http<TaxSummary>('/reports/tax')
const monthLabel = (key: string) => new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export default function TaxGst() {
  const req = useRequest(load)
  return (
    <>
      <PageHeader title="Tax & GST" subtitle="Fees and interest by month of payout, and the GST on those fees." />
      <Async req={req}>
        {({ rows, totals, gstRatePercent }) => (
          <>
            <KpiRow
              items={[
                { label: 'Fees charged', value: money(totals.fees), sub: 'All payouts', trend: 'Taken from each advance' },
                { label: `GST on fees (${gstRatePercent}%)`, value: money(totals.gstOnFees), sub: 'To be paid to the tax office', trend: 'Worked out here' },
                { label: 'Interest taken', value: money(totals.interest), sub: 'Upfront, earned over the term', trend: 'Not subject to GST here' },
                { label: 'GST on invoices', value: money(totals.invoiceGst), sub: 'Charged by suppliers', trend: 'On financed invoices, for reference' },
              ]}
            />
            <Notice kind="info">GST on fees is calculated from the fees in each payout at {gstRatePercent}%. No journal is posted for it, so the ledger and trial balance do not include it.</Notice>
            <DataTable
              title="By month"
              columns={[
                { key: 'month', header: 'Month', render: (r) => <b>{monthLabel(r.month)}</b> },
                { key: 'invoices', header: 'Invoices paid', align: 'right' },
                { key: 'invoiceAmount', header: 'Invoice value', align: 'right', render: (r) => money(r.invoiceAmount) },
                { key: 'fees', header: 'Fees', align: 'right', render: (r) => money(r.fees) },
                { key: 'gstOnFees', header: `GST on fees`, align: 'right', render: (r) => money(r.gstOnFees) },
                { key: 'interest', header: 'Interest', align: 'right', render: (r) => money(r.interest) },
              ]}
              rows={rows}
              rowKey={(r) => r.month}
              empty="No payout has been made yet, so there are no fees to report."
            />
          </>
        )}
      </Async>
    </>
  )
}
