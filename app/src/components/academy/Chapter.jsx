// Ett kapitel på lärstigen: läs, prova i din odling, testa dig.

import { useState } from 'react'
import { Button, SectionLabel, AiNote } from '../ui'
import Quiz from './Quiz'

export default function Chapter({ chapter, read, onBack, onNavigate, onRead, onNext }) {
  const [quiz, setQuiz] = useState(false)
  const [done, setDone] = useState(read)

  return (
    <div className="academy-page">
      <div>
        <Button variant="link" onClick={onBack}>← Akademin</Button>
        <p className="t-label" style={{ margin: '8px 0 4px', color: 'var(--text-muted)' }}>Kapitel {String(chapter.id).padStart(2, '0')}</p>
        <h1 className="t-display-m" style={{ margin: 0 }}>{chapter.title}</h1>
        <p className="t-small" style={{ margin: '6px 0 0', color: 'var(--text-muted)' }}>{chapter.sub}</p>
      </div>

      <section className="card" aria-label="Läs" style={{ display: 'grid', gap: '16px' }}>
        {chapter.sections.map(s => (
          <div key={s.heading}>
            <h2 className="t-heading-s" style={{ margin: '0 0 4px' }}>{s.heading}</h2>
            <p className="t-prose" style={{ margin: 0 }}>{s.text}</p>
          </div>
        ))}
        <AiNote status={chapter.status} />
      </section>

      {chapter.tryIt && (
        <section className="card card--soft" aria-labelledby="try" style={{ display: 'grid', gap: '8px', justifyItems: 'start' }}>
          <SectionLabel id="try" style={{ margin: 0 }}>Prova i din odling</SectionLabel>
          <p className="t-small" style={{ margin: 0 }}>{chapter.tryIt.text}</p>
          <Button variant="link" onClick={() => onNavigate(chapter.tryIt.action)}>{chapter.tryIt.label} →</Button>
        </section>
      )}

      <section className="card" aria-labelledby="test" style={{ display: 'grid', gap: '12px' }}>
        <SectionLabel id="test" style={{ margin: 0 }}>Testa dig</SectionLabel>
        {!quiz && (
          <>
            <p className="t-small" style={{ margin: 0 }}>Tre frågor om kapitlet. Det gör inget om du svarar fel.</p>
            <Button variant="primary" onClick={() => setQuiz(true)}>Starta</Button>
          </>
        )}
        {quiz && (
          <Quiz questions={chapter.quiz} doneLabel={onNext ? 'Nästa kapitel' : 'Tillbaka till Akademin'}
            onDone={async () => { if (!done) { setDone(true); await onRead() } if (onNext) onNext(); else onBack() }} />
        )}
      </section>

      {!quiz && !done && (
        <Button variant="ghost" onClick={async () => { setDone(true); await onRead() }}>Markera som läst utan att testa</Button>
      )}
      {done && !quiz && <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>✓ Läst</p>}
    </div>
  )
}
