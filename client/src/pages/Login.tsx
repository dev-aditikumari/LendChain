import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/Button'
import { Field } from '../components/Field'
import Logo from '../components/Logo'
import { messageFor } from '../api/http'
import { HOME, ROLES, ROLE_LABEL, type Role } from '../lib/permissions'

// how the product works, not made-up numbers
const FACTS = [
  { value: '2 people', label: 'agree before money moves' },
  { value: '10 roles', label: 'each with their own screens' },
  { value: '1 ledger', label: 'nothing is ever rubbed out' },
]

// the demo password is public on purpose, so visitors can sign in without hunting for it
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD || 'Demo@1234'

// demo accounts from the seed data, used to fill the email field
const DEMO_EMAIL: Record<Role, string> = {
  supplier: 'supplier@lendchain.test',
  buyer: 'buyer@lendchain.test',
  analyst: 'analyst@lendchain.test',
  approver: 'approver@lendchain.test',
  finance: 'finance@lendchain.test',
  ops: 'ops@lendchain.test',
  accounts: 'accounts@lendchain.test',
  collections: 'collections@lendchain.test',
  risk: 'risk1@lendchain.test',
  admin: 'admin@lendchain.test',
}

export default function Login() {
  const { user, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={HOME[user.role]} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section
        className="relative flex flex-col justify-between gap-10 overflow-hidden p-8 text-white sm:p-12"
        style={{
          background:
            'radial-gradient(circle at 100% 0%, rgba(255,201,77,.32), transparent 40%), radial-gradient(circle at 0% 100%, rgba(56,189,248,.28), transparent 42%), linear-gradient(160deg, #2D1B7A 0%, #1C1250 58%, #0F2B66 100%)',
        }}
      >
        <Logo size={44} />
        <div>
          <h1 className="max-w-[460px] text-[40px] leading-[1.1] sm:text-[48px]">Invoices funded in days, not months.</h1>
          <p className="mt-4 max-w-[440px] text-[17px] text-white/90">
            Suppliers get paid early against confirmed invoices. Buyers keep their payment terms.
          </p>
          <div className="mt-8 grid max-w-[520px] grid-cols-3 gap-3">
            {FACTS.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur">
                <p className="font-display m-0 text-[22px] font-extrabold">{s.value}</p>
                <p className="m-0 text-xs text-white/85">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="m-0 mb-2 text-sm text-white/85">Try a role (fills the email and password):</p>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => { setEmail(DEMO_EMAIL[r]); setPassword(DEMO_PASSWORD) }}
                className="min-h-11 cursor-pointer rounded-full border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
              >
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid place-items-center bg-[#FBF7FF]/70 p-6 sm:p-12">
        <form onSubmit={submit} className="grid w-full max-w-[400px] gap-4" noValidate>
          <div>
            <h2 className="text-[30px]">Welcome back</h2>
            <p className="m-0 mt-1 text-muted">Sign in to your LendChain workspace.</p>
          </div>
          <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p role="alert" className="m-0 rounded-[10px] bg-[#FDE2E2] px-3 py-2 text-sm font-semibold text-[#8A1C1C]">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</Button>
          <div className="rounded-[10px] border border-[#E3DAF3] bg-white px-3 py-2 text-xs text-muted">
            <p className="m-0 font-semibold text-ink">Demo logins</p>
            <p className="m-0 mt-1">Email: <span className="font-mono">supplier@lendchain.test</span> (or pick any role on the left)</p>
            <p className="m-0">Password: <span className="font-mono">{DEMO_PASSWORD}</span> for every account</p>
          </div>
        </form>
      </section>
    </div>
  )
}
