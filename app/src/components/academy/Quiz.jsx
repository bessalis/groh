// En fråga i taget med tre svar. Används för kapitlens "Testa dig" och för
// övningen med familjerna. Rätt och fel visas med text, inte bara färg.

import { useState } from 'react'
import { Button } from '../ui'

export default function Quiz({ questions, onDone, doneLabel = 'Klar' }) {
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState(null)
  const [results, setResults] = useState([])

  if (index >= questions.length) {
    const right = results.filter(r => r.correct).length
    return (
      <div className="quiz" aria-live="polite">
        <p className="t-heading-s" style={{ margin: 0 }}>{right} av {questions.length} rätt</p>
        <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>
          {right === questions.length ? 'Snyggt, allt satt.' : 'Det du missade kommer tillbaka en annan gång.'}
        </p>
        <Button variant="primary" onClick={() => onDone(results)}>{doneLabel}</Button>
      </div>
    )
  }

  const q = questions[index]
  const answered = chosen !== null
  const correct = answered && chosen === q.answer

  function choose(i) {
    if (answered) return
    setChosen(i)
    setResults(r => [...r, { key: q.key, correct: i === q.answer }])
  }

  return (
    <div className="quiz">
      <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>Fråga {index + 1} av {questions.length}</p>
      <p className="t-heading-s" id={`q-${index}`} style={{ margin: 0 }}>{q.q}</p>
      <div role="radiogroup" aria-labelledby={`q-${index}`} className="quiz__options">
        {q.options.map((text, i) => {
          const state = !answered ? '' : i === q.answer ? 'right' : i === chosen ? 'wrong' : ''
          return (
            <button key={i} type="button" role="radio" aria-checked={chosen === i} disabled={answered && chosen !== i && i !== q.answer}
              className={`quiz__option ${state ? `quiz__option--${state}` : ''}`} onClick={() => choose(i)}>
              <span>{text}</span>
              {state === 'right' && <span className="quiz__mark">✓ Rätt svar</span>}
              {state === 'wrong' && <span className="quiz__mark">Ditt svar</span>}
            </button>
          )
        })}
      </div>
      {answered && (
        <div aria-live="polite" style={{ display: 'grid', gap: '10px' }}>
          <p className="t-small" style={{ margin: 0, fontWeight: 700 }}>{correct ? 'Rätt!' : 'Inte riktigt.'}</p>
          <Button variant="secondary" onClick={() => { setIndex(index + 1); setChosen(null) }}>
            {index + 1 < questions.length ? 'Nästa fråga' : 'Se resultatet'}
          </Button>
        </div>
      )}
    </div>
  )
}
