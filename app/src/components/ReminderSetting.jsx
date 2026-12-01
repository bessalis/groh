// Påminnelser i Profil: slå på/av på den här enheten, veckovis eller daglig,
// och skicka en testpåminnelse. Se lib/push.js.

import { useEffect, useState } from 'react'
import { Button } from './ui'
import { pushSupport, reminderState, enableReminders, disableReminders, setCadence, sendTestReminder } from '../lib/push'

const CADENCES = [
  ['weekly', 'Veckovis', 'Måndag morgon, med veckans steg.'],
  ['daily', 'Daglig', 'På morgonen, bara de dagar något ska göras.'],
]

const SUPPORT_TEXT = {
  install: 'På iPhone och iPad kan Groh! bara skicka påminnelser när appen ligger på hemskärmen. Tryck på dela-knappen i Safari, välj Lägg till på hemskärmen och öppna Groh! därifrån.',
  unsupported: 'Den här webbläsaren kan inte ta emot påminnelser. Prova Safari på iPhone (från hemskärmen), eller Chrome eller Firefox.',
  denied: 'Notiser är avstängda för Groh! i telefonens inställningar. Slå på dem där, så kan du välja påminnelser här.',
  'missing-key': 'Påminnelserna är inte påslagna i appen än.',
}

export default function ReminderSetting() {
  const support = pushSupport()
  const [state, setState] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    reminderState().then(s => { if (live) setState(s) }).catch(() => { if (live) setState({ cadence: null, thisDevice: false }) })
    return () => { live = false }
  }, [])

  async function run(fn) {
    setBusy(true); setError(''); setMessage('')
    try { await fn() } catch { setError('Det gick inte. Försök igen om en stund.') }
    setBusy(false)
  }

  const turnOn = () => run(async () => {
    const ok = await enableReminders(state?.cadence || 'weekly')
    if (!ok) { setError(SUPPORT_TEXT.denied); return }
    setState({ cadence: state?.cadence || 'weekly', thisDevice: true })
  })
  const turnOff = () => run(async () => {
    await disableReminders()
    setState(await reminderState())
  })
  const choose = cadence => run(async () => {
    await setCadence(cadence)
    setState({ ...state, cadence })
  })
  const test = () => run(async () => {
    const { sent } = await sendTestReminder()
    setMessage(sent ? 'Skickat. Påminnelsen kommer om en liten stund.' : 'Hittade ingen enhet att skicka till. Slå av och på igen.')
  })

  const on = Boolean(state?.thisDevice && state?.cadence)

  return (
    <div style={{ display: 'grid', gap: '10px' }}>
      <h2 className="field-label" style={{ margin: 0 }}>Påminnelser</h2>
      <p className="t-small" style={{ margin: 0 }}>
        En samlad påminnelse när det är dags att så, titta efter groning, skola om eller plantera ut. Aldrig en notis per frö, och ingen notis alls när inget är på gång.
      </p>

      {support !== 'ready' && <p className="t-small" style={{ margin: 0 }}>{SUPPORT_TEXT[support]}</p>}

      {support === 'ready' && state && (
        <>
          {on && (
            <div className="chips" role="radiogroup" aria-label="Hur ofta">
              {CADENCES.map(([value, label]) => (
                <button key={value} type="button" role="radio" aria-checked={state.cadence === value} className="chip"
                  disabled={busy} onClick={() => state.cadence !== value && choose(value)}>{label}</button>
              ))}
            </div>
          )}
          {on && <p className="t-small" style={{ margin: 0 }}>{CADENCES.find(c => c[0] === state.cadence)?.[2]} Månadens säsongstips kommer med i den första påminnelsen varje månad.</p>}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {on
              ? <>
                  <Button onClick={test} disabled={busy}>Skicka en nu</Button>
                  <Button variant="ghost" onClick={turnOff} disabled={busy}>Stäng av</Button>
                </>
              : <Button onClick={turnOn} disabled={busy}>Slå på påminnelser</Button>}
          </div>
        </>
      )}

      {message && <p role="status" className="t-small" style={{ margin: 0 }}>{message}</p>}
      {error && <p role="alert" className="t-small" style={{ color: 'var(--danger-text)', margin: 0 }}>{error}</p>}
    </div>
  )
}
