import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { http } from '../api/http'
import type { MasterEntity } from '../api/types'
import Button from '../components/Button'
import Card from '../components/Card'
import DataTable from '../components/DataTable'
import { Field, SelectField } from '../components/Field'
import FormCard from '../components/FormCard'
import KpiRow from '../components/KpiRow'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import { Async, ErrorMessage, useMutation, useRequest } from '../components/RequestState'
import StatusPill, { type PillKind } from '../components/StatusPill'

const load = () => http<MasterEntity[]>('/master-data')
const KYC: Record<MasterEntity['kycStatus'], { label: string; kind: PillKind }> = {
  VERIFIED: { label: 'Verified', kind: 'success' },
  UNDER_REVIEW: { label: 'Under review', kind: 'warning' },
  PENDING: { label: 'Pending', kind: 'neutral' },
  REJECTED: { label: 'Rejected', kind: 'danger' },
}

export default function MasterData() {
  const { can } = useAuth()
  const req = useRequest(load)
  const m = useMutation()
  const [kind, setKind] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<MasterEntity | null>(null)
  const [account, setAccount] = useState('')
  const [again, setAgain] = useState('')
  const [saved, setSaved] = useState('')
  const digits = /^\d{9,18}$/.test(account)
  const matches = account === again
  const open = (e: MasterEntity) => { setEditing(e); setAccount(''); setAgain(''); setSaved(''); m.clear() }
  const save = async () => {
    if (!editing) return
    const done = await m.run(() => http(`/entities/${editing.id}/bank`, { method: 'PATCH', body: { bankAccount: account } }))
    if (!done) return
    setSaved(`${editing.legalName}: new account saved. The company is back under KYC review, so an analyst has to verify it before the next payout.`)
    setEditing(null)
    req.reload()
  }
  return (
    <>
      <PageHeader title="Master data" subtitle="The suppliers and buyers other screens depend on. PAN and bank account numbers are masked." />
      <Async req={req}>
        {(all) => {
          const rows = all.filter((e) => (!kind || e.kind === kind) && (!q || `${e.legalName} ${e.gstin}`.toLowerCase().includes(q.toLowerCase())))
          return (
            <>
              <KpiRow
                items={[
                  { label: 'Suppliers', value: String(all.filter((e) => e.kind === 'SUPPLIER').length), sub: 'On the platform', trend: 'Each needs a program' },
                  { label: 'Buyers', value: String(all.filter((e) => e.kind === 'BUYER').length), sub: 'Confirm and repay invoices', trend: 'Rated by risk' },
                  { label: 'KYC verified', value: String(all.filter((e) => e.kycStatus === 'VERIFIED').length), sub: `of ${all.length}`, trend: 'Only verified companies get paid' },
                  { label: 'Missing bank account', value: String(all.filter((e) => e.kind === 'SUPPLIER' && !e.bankAccount).length), pill: all.some((e) => e.kind === 'SUPPLIER' && !e.bankAccount) ? { text: 'Fix first', kind: 'danger' } : undefined, sub: 'Suppliers', trend: 'A payout cannot be sent without one' },
                ]}
              />
              <Card title="Filters">
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField label="Type" value={kind} onChange={(e) => setKind(e.target.value)}>
                    <option value="">Suppliers and buyers</option>
                    <option value="SUPPLIER">Suppliers</option>
                    <option value="BUYER">Buyers</option>
                  </SelectField>
                  <Field label="Search name or GSTIN" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
              </Card>
              {saved ? <Notice kind="success">{saved}</Notice> : null}
              {editing ? (
                <FormCard
                  title={`Change bank account for ${editing.legalName}`}
                  onSubmit={() => digits && matches && save()}
                  buttons={
                    <>
                      <Button type="submit" disabled={m.busy || !digits || !matches}>Save account</Button>
                      <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                    </>
                  }
                >
                  <Notice kind="warning">Saving puts this company back under KYC review. No payout to it is released until an analyst verifies it again.</Notice>
                  <Field label="New account number" inputMode="numeric" value={account} onChange={(e) => setAccount(e.target.value.trim())} hint="9 to 18 digits" />
                  <Field label="Type it again" inputMode="numeric" value={again} onChange={(e) => setAgain(e.target.value.trim())} hint={again && !matches ? 'The two numbers do not match' : undefined} />
                  {m.error ? <ErrorMessage error={m.error} /> : null}
                </FormCard>
              ) : null}
              <DataTable
                title={`Companies (${rows.length})`}
                columns={[
                  { key: 'legalName', header: 'Company', render: (r) => <span><b>{r.legalName}</b><span className="block text-xs text-muted">{r.kind === 'SUPPLIER' ? 'Supplier' : 'Buyer'} · rating {r.rating}</span></span> },
                  { key: 'ids', header: 'GSTIN / PAN', render: (r) => <span className="font-mono text-sm">{r.gstin}<span className="block text-xs text-muted">{r.pan}</span></span> },
                  { key: 'bank', header: 'Bank account', render: (r) => (r.bankAccount ? <span className="font-mono text-sm">{r.bankAccount}</span> : r.kind === 'SUPPLIER' ? <StatusPill kind="danger">Missing</StatusPill> : '-') },
                  { key: 'contact', header: 'Contact', render: (r) => (r.contactName ? <span>{r.contactName}<span className="block text-xs text-muted">{r.contactEmail}</span></span> : 'Not recorded') },
                  { key: 'kyc', header: 'KYC', render: (r) => <span><StatusPill kind={KYC[r.kycStatus].kind}>{KYC[r.kycStatus].label}</StatusPill>{r.kycStatus === 'UNDER_REVIEW' && r.kycRemarks ? <span className="mt-1 block max-w-[220px] text-xs text-muted">{r.kycRemarks}</span> : null}</span> },
                  { key: 'use', header: 'In use', render: (r) => `${r.programs} program${r.programs === 1 ? '' : 's'}, ${r.invoices} invoice${r.invoices === 1 ? '' : 's'}` },
                  ...(can('entity:bank') ? [{ key: 'act', header: 'Action', render: (r: MasterEntity) => r.kind === 'SUPPLIER' ? <Button variant="row" disabled={m.busy} onClick={() => open(r)}>Change account</Button> : null }] : []),
                ]}
                rows={rows}
                rowKey={(r) => r.id}
                empty={all.length ? 'No company matches these filters.' : 'No company has been added yet.'}
              />
            </>
          )
        }}
      </Async>
    </>
  )
}
