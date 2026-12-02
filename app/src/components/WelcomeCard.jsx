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
  const { zone, chosen } = readZone(user)
  const hasSeeds = seedCount > 0
  if (user.user_metadata?.welcome_done || (chosen && hasSeeds && planned)) return null

  async function chooseZone(z) {
    setSaving(true); setError('')
    try { setUser(await saveZone(z)); onZoneChanged?.() } catch { setError('Kunde inte spara zonen. Försök igen.') }
    setSaving(false)
  }

  async function hide() {
    const { data } = await supabase.auth.updateUser({ data: { welcome_done: true } })
    if (data?.user) setUser(data.user)
  }

  const step = (done, title, children) => (
    <li className={`welcome-step${done ? ' welcome-step--done' : ''}`}>
      <span className="welcome-step__mark" aria-hidden="true">{done ? '✓' : ''}</span>
      <div style={{ display: 'grid', gap: '8px', minWidth: 0 }}>
        <p className="t-heading-s welcome-step__title" style={{ margin: 0 }}>
          {title}<span className="sr-only">{done ? ' (klart)' : ''}</span>
        </p>
        {!done && children}
      </div>
    </li>
  )

  return (
    <section className="card card--soft" aria-labelledby="welcome-title" style={{ display: 'grid', gap: '14px' }}>
      <div>
        <SectionLabel as="h3" id="welcome-title" style={{ margin: 0 }}>Välkommen till Groh!</SectionLabel>
        <p className="t-small" style={{ margin: '4px 0 0' }}>Tre steg så kommer du igång. De bockas av när de är gjorda.</p>
      </div>
      <ol className="welcome-steps">
        {step(chosen, 'Välj din odlingszon', (
          <>
            <ZonePicker zone={zone} chosen={chosen} onChange={chooseZone} saving={saving}
              colors={{ text: 'var(--text)', muted: 'var(--text-muted)', border: 'var(--border-color)', cardBg: 'var(--surface)', activeBg: 'var(--accent-selected)' }} />
            {error && <p role="alert" className="t-small" style={{ margin: 0, color: 'var(--danger-text)' }}>{error}</p>}
          </>
        ))}
        {step(hasSeeds, 'Lägg in dina fröer', (
          <>
            <p className="t-small" style={{ margin: 0 }}>Fotografera fröpåsarna, flera på en gång om du vill. Groh! läser av dem åt dig.</p>
            <div><Button onClick={onAdd}>Lägg till fröer</Button></div>
          </>
        ))}
        {step(planned, 'Planera årets sådd', (
          <>
            <p className="t-small" style={{ margin: 0 }}>Välj vilka fröer du vill så i år, så räknar Groh! ut när det är dags för varje steg.</p>
            <div><Button onClick={onOpenPlan}>Planera årets sådd</Button></div>
          </>
        ))}
      </ol>
      <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>
        Har du synpunkter? Skriv dem under Tyck till i Profil.
      </p>
      <div><Button variant="link" onClick={hide}>Dölj välkomstkortet</Button></div>
    </section>
  )
}
