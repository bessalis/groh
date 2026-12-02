import { useState } from 'react'
import plantImg from '../assets/login-brysselkal.webp'
import grohLogo from '../assets/groh.svg'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const bg = 'var(--bg)'
  const cardBg = 'var(--surface)'
  const muted = 'var(--text-muted)'

  async function handleSubmit() {
    if (!email || !password) { setError('Fyll i e-post och lösenord.'); return }
    if (mode === 'signup' && password.length < 6) { setError('Lösenordet behöver vara minst 6 tecken.'); return }
    setLoading(true); setError(''); setSuccess('')
    if (mode === 'login') {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) {
        setError(/confirm/i.test(err.message) ? 'Bekräfta din e-post först. Länken finns i mejlet från Groh!.' : 'Fel e-post eller lösenord.')
        setLoading(false); return
      }
      onLogin && onLogin()
    } else {
      const { data, error: err } = await supabase.auth.signUp({ email, password })
      if (err) {
        setError(/registered|exists/i.test(err.message) ? 'Det finns redan ett konto med den e-posten. Logga in i stället.'
          : /password/i.test(err.message) ? 'Lösenordet godtogs inte. Prova ett längre.'
          : 'Kunde inte skapa kontot. Försök igen om en stund.')
        setLoading(false); return
      }
      // Utan e-postbekräftelse (t.ex. i utvecklingsdatabasen) är man inloggad direkt.
      if (data?.session) { onLogin && onLogin(); setLoading(false); return }
      setSuccess('Nästan klart! Bekräfta kontot med länken vi har mejlat dig.')
    }
    setLoading(false)
  }

  return (
    <div style={{ background: bg, minHeight: '100vh', maxWidth: '390px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div style={{ width: '220px', height: '220px', margin: '0 auto 24px', overflow: 'hidden' }}>
        <img src={plantImg} alt="" style={{ width: '100%', objectFit: 'contain' }} className="img-adapt" />
      </div>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ margin: '0 0 8px', lineHeight: 0 }}>
          <img src={grohLogo} alt="Groh!" style={{ width: '170px', display: 'inline-block' }} className="logo-adapt" />
        </h1>
        <p className="t-body" style={{ color: muted, margin: 0 }}>Din digitala trädgård</p>
      </div>
      <div className="card card--roomy" style={{ width: '100%' }}>
        <div role="group" aria-label="Logga in eller skapa konto" style={{ display: 'flex', marginBottom: '24px', background: bg, borderRadius: '10px', padding: '4px' }}>
          {[['login', 'Logga in'], ['signup', 'Skapa konto']].map(([m, label]) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(''); setSuccess('') }}
              className="t-small login-tab" style={{ background: mode === m ? cardBg : 'transparent' }}>{label}</button>
          ))}
        </div>
        <form onSubmit={e => { e.preventDefault(); handleSubmit() }} noValidate>
        <label className="field" style={{ marginBottom: '12px' }}>
          <span className="field-label">E-post</span>
          <input className="field-input" value={email} onChange={e => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="din@epost.se" />
        </label>
        <label className="field" style={{ marginBottom: '20px' }}>
          <span className="field-label">Lösenord</span>
          <input className="field-input" value={password} onChange={e => setPassword(e.target.value)} type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} aria-describedby="pw-hint" />
          <span id="pw-hint" className="field-hint">{mode === 'signup' ? 'Minst 6 tecken.' : ''}</span>
        </label>
        {error && <p role="alert" className="t-small" style={{ color: 'var(--danger-text)', textAlign: 'center', margin: '0 0 12px' }}>{error}</p>}
        {success && <p role="status" className="t-small" style={{ color: muted, textAlign: 'center', margin: '0 0 12px' }}>{success}</p>}
        <Button type="submit" variant="primary" large full disabled={loading}>
          {loading ? 'Vänta…' : mode === 'login' ? 'Logga in' : 'Skapa konto'}
        </Button>
        </form>
        {mode === 'signup' && (
          <p className="t-caption" style={{ color: muted, textAlign: 'center', margin: '12px 0 0' }}>
            Så hanterar vi dina uppgifter: <a href="/integritet/" style={{ color: 'inherit' }}>integritetspolicyn</a>.
          </p>
        )}
        <p className="t-caption" style={{ textAlign: 'center', margin: '16px 0 0' }}>
          <a href="/integritet/" style={{ color: muted }}>Integritetspolicy</a> · <a href="/support/" style={{ color: muted }}>Support</a>
        </p>
      </div>
    </div>
  )
}
