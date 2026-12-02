// Tyck till om Groh!: en textruta och en knapp. Inget annat skickas med än
// texten och var i appen man är.
import { useState } from 'react'
import { Button } from './ui'
import { sendFeedback } from '../lib/feedback'

export default function FeedbackForm({ page = 'profil' }) {
  const [message, setMessage] = useState('')
  const [state, setState] = useState('idle')   // idle | sending | sent | error | empty

  async function submit(e) {
    e.preventDefault()
    if (!message.trim()) { setState('empty'); return }
    setState('sending')
    try { await sendFeedback(message, page); setMessage(''); setState('sent') } catch { setState('error') }
  }

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: '10px' }}>
      <h2 className="field-label" style={{ margin: 0 }}>Tyck till om Groh!</h2>
      <p className="t-small" style={{ margin: 0 }}>Vad fungerar, vad skaver, vad saknar du? Linnéa läser allt som kommer in.</p>
      <label className="field">
        <span className="sr-only">Din synpunkt</span>
        <textarea className="field-input" rows={4} maxLength={4000} value={message}
          onChange={e => { setMessage(e.target.value); if (state !== 'sending') setState('idle') }}
          aria-invalid={state === 'empty'} aria-describedby={state === 'empty' ? 'feedback-empty' : undefined} />
      </label>
      {state === 'empty' && <p id="feedback-empty" className="t-small" style={{ margin: 0, color: 'var(--danger-text)' }}>Skriv något först.</p>}
      <div>
        <Button type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Skickar …' : 'Skicka'}</Button>
      </div>
      {state === 'sent' && <p role="status" className="t-small" style={{ margin: 0 }}>Tack! Synpunkten har kommit fram.</p>}
      {state === 'error' && <p role="alert" className="t-small" style={{ margin: 0, color: 'var(--danger-text)' }}>Det gick inte att skicka. Försök igen om en stund.</p>}
    </form>
  )
}
