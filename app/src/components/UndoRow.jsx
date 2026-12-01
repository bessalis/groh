// Den lilla raden som visas när man tryckt på ett frö: vad som hände, och en
// väg tillbaka. Del av riktning A ("bilden är knappen"): inga stora knappar,
// men allt går att ångra direkt.

import { Button } from './ui'

export default function UndoRow({ text, onUndo, undoLabel = 'Ångra', busy, children }) {
  return (
    <div className="undo-row" role="status">
      <span className="t-small undo-row__text">{text}</span>
      <span className="undo-row__actions">
        {onUndo && <Button variant="link" onClick={onUndo} disabled={busy}>{undoLabel}</Button>}
        {children}
      </span>
    </div>
  )
}
