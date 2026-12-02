// Välkomstkortet på startsidan för nya odlare: tre steg som bockas av när de
// är gjorda. Zonen väljs direkt i kortet så att datumen blir rätt från början.
// Försvinner när allt är gjort, eller när man döljer det (sparas på kontot).

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Button, SectionLabel } from './ui'
import ZonePicker from './ZonePicker'
import { readZone, saveZone } from '../lib/zone'
import { currentSeason } from '../lib/plantTimeline'

export default function WelcomeCard({ seedCount, onAdd, onOpenPlan, onZoneChanged }) {
  const [user, setUser] = useState(null)
  const [planned, setPlanned] = useState(null)   // finns något i årets sådd?
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null))
    supabase.from('plants').select('id', { count: 'exact', head: true })
      .eq('season', currentSeason()).not('template', 'is', null)
      .then(({ count }) => setPlanned(Boolean(count)))
  }, [])

  if (!user || planned === null) return null
  const meta = user.user_metadata || {}
  const { zone, chosen } = readZone(user)
  const seedsDone = seedCount > 0 || Boolean(meta.welcome_skip_seeds)
  if (meta.welcome_done || (chosen && seedsDone && planned)) return null

  async function chooseZone(z) {
    setSaving(true); setError('')
    try { setUser(await saveZone(z)); onZoneChanged?.() } catch { setError('Kunde inte spara zonen. Försök igen.') }
    setSaving(false)
  }

  async function saveMeta(data) {
    const { data: res } = await supabase.auth.updateUser({ data })
    if (res?.user) setUser(res.user)
  }

  // Ett steg i taget: bara det första som inte är gjort visar sin text och sin
  // knapp. Fröerna går att hoppa över och lägga in senare.
  const steps = [
    { id: 'zone', done: chosen, title: 'Välj din odlingszon' },
    { id: 'seeds', done: seedsDone, skipped: seedCount === 0 && meta.welcome_skip_seeds, title: 'Lägg in dina fröer',
      text: 'Fotografera fröpåsarna, flera på en gång om du vill. Groh! läser av dem åt dig.',
      action: onAdd, label: 'Lägg till fröer', skip: () => saveMeta({ welcome_skip_seeds: true }) },
    { id: 'plan', done: planned, title: 'Planera årets sådd',
      text: 'Välj vilka fröer du vill så i år, så räknar Groh! ut när det är dags för varje steg.',
      action: onOpenPlan, label: 'Planera årets sådd' },
  ]
  const current = steps.find(st => !st.done)?.id

  return (
    <section className="card card--soft" aria-labelledby="welcome-title" style={{ display: 'grid', gap: '14px' }}>
      <div>
        <SectionLabel as="h3" id="welcome-title" style={{ margin: 0 }}>Välkommen till Groh!</SectionLabel>
        <p className="t-small" style={{ margin: '4px 0 0' }}>Tre steg så kommer du igång.</p>
      </div>
      <ol className="welcome-steps">
        {steps.map(st => (
          <li key={st.id} className={`welcome-step${st.done ? ' welcome-step--done' : ''}${st.id === current ? ' welcome-step--current' : ''}`}
            aria-current={st.id === current ? 'step' : undefined}>
            <span className="welcome-step__mark" aria-hidden="true">{st.skipped ? '–' : st.done ? '✓' : ''}</span>
            <div style={{ display: 'grid', gap: '8px', minWidth: 0 }}>
              <p className="t-heading-s welcome-step__title" style={{ margin: 0 }}>
                {st.title}<span className="sr-only">{st.skipped ? ' (överhoppat)' : st.done ? ' (klart)' : ''}</span>
              </p>
              {st.skipped && <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>Överhoppat. Du kan lägga in fröer när du vill under Fröer.</p>}
              {st.id === current && st.id === 'zone' && (
                <>
                  <ZonePicker zone={zone} chosen={chosen} onChange={chooseZone} saving={saving}
                    colors={{ text: 'var(--text)', muted: 'var(--text-muted)', border: 'var(--border-color)', cardBg: 'var(--surface)', activeBg: 'var(--accent-selected)' }} />
                  {error && <p role="alert" className="t-small" style={{ margin: 0, color: 'var(--danger-text)' }}>{error}</p>}
                </>
              )}
              {st.id === current && st.action && (
                <>
                  <p className="t-small" style={{ margin: 0 }}>{st.text}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px' }}>
                    <Button variant="primary" onClick={st.action}>{st.label}</Button>
                    {st.skip && <Button variant="link" onClick={st.skip}>Hoppa över</Button>}
                  </div>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>
        Har du synpunkter? Skriv dem under Tyck till i Profil.
      </p>
      <div><Button variant="link" onClick={() => saveMeta({ welcome_done: true })}>Dölj välkomstkortet</Button></div>
    </section>
  )
}
