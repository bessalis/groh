// Lär med händerna: en övning steg för steg.

import { Button, SectionLabel, AiNote } from '../ui'

export default function Exercise({ exercise, onBack, onNavigate }) {
  return (
    <div className="academy-page">
      <div>
        <Button variant="link" onClick={onBack}>← Akademin</Button>
        <p className="t-label" style={{ margin: '8px 0 4px', color: 'var(--text-accent)' }}>Från teori till praktik</p>
        <h1 className="t-display-m" style={{ margin: 0 }}>{exercise.title}</h1>
        <p className="t-small" style={{ margin: '6px 0 0', color: 'var(--text-muted)' }}>{exercise.sub}</p>
      </div>
      <section className="card" aria-labelledby="steps" style={{ display: 'grid', gap: '10px' }}>
        <SectionLabel id="steps" style={{ margin: 0 }}>Så gör du</SectionLabel>
        <ol className="exercise-steps">
          {exercise.steps.map(step => <li key={step} className="t-body">{step}</li>)}
        </ol>
        <AiNote status={exercise.status} />
      </section>
      {exercise.tryIt && (
        <section className="card card--soft" style={{ display: 'grid', gap: '8px', justifyItems: 'start' }}>
          <p className="t-small" style={{ margin: 0 }}>{exercise.tryIt.text}</p>
          <Button variant="link" onClick={() => onNavigate(exercise.tryIt.action)}>{exercise.tryIt.label} →</Button>
        </section>
      )}
    </div>
  )
}
