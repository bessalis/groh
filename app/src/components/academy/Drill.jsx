// Växtkännedom: öva familjerna för dina egna fröer, med upprepning.

import { useState } from 'react'
import { Button } from '../ui'
import Quiz from './Quiz'
import { buildDrill, saveDrill } from '../../lib/academy'

const label = s => s.swedish_name || s.seeds?.[0]?.name || s.species

export default function Drill({ families, progress, onBack, onSaved }) {
  const [drill] = useState(() => buildDrill(families, progress))
  const [error, setError] = useState('')

  const questions = drill.map(d => ({
    key: d.species.key,
    q: `Vilken familj hör ${label(d.species)} till?`,
    options: d.options.map(o => o.latin ? `${o.name} (${o.latin})` : o.name),
    answer: d.options.findIndex(o => o.latin === d.answer),
  }))

  async function done(results) {
    try {
      onSaved(await saveDrill(progress, results))
      onBack()
    } catch {
      setError('Det gick inte att spara. Försök igen.')
    }
  }

  return (
    <div className="academy-page">
      <div>
        <Button variant="link" onClick={onBack}>← Akademin</Button>
        <h1 className="t-display-m" style={{ margin: '8px 0 6px' }}>Öva familjerna</h1>
        <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>
          Det du kan kommer tillbaka mer sällan, det du missar oftare.
        </p>
      </div>
      <section className="card">
        {questions.length
          ? <Quiz questions={questions} onDone={done} doneLabel="Spara och gå tillbaka" />
          : <p className="t-small" style={{ margin: 0 }}>Familjerna för dina fröer hämtas fortfarande. Försök igen om en stund.</p>}
        {error && <p className="t-small" role="alert" style={{ margin: '8px 0 0', color: 'var(--danger-text)' }}>{error}</p>}
      </section>
    </div>
  )
}
