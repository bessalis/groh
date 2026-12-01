// "I kärlen": varje kärl ritas som det ser ut på fönsterbrädan, en ruta per
// plats med fröets bild. Väntande fröer är dämpade, de som grott syns i full
// färg med en grodd. Bilden är knappen: tryck på ett frö som tittat fram så är
// det markerat som grott, med en rad under för att ångra eller öppna fröet.
// Visas överst i Mina frön och på Årets sådd. Hämtar själv. Skickar sidan med
// onChange anropas den när något sparats; sidan läser då om och ökar reloadKey.

import { useEffect, useState } from 'react'
import { Button, SectionLabel, AiNote } from './ui'
import UndoRow from './UndoRow'
import MarkDot from './MarkDot'
import SeedImage from './SeedImage'
import { Icon } from './Icon'
import { isoDate } from '../lib/timeline'
import { journeyKey, phaseOf, sameJourney, setJourneyPhase, setJourneyStep, PHASES } from '../lib/journeys'
import { loadImageIndex, imageFor } from '../lib/seedImages'
import { containerLabel, loadActiveSowings, waitingText, dayOf, inContainer, hasGerminated, slotCount } from '../lib/containers'
import '../styles/containers.css'

const dayText = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' })

// Rutorna i kärlet: en per plats (brätte, kruka), annars en per planta (friland).
function cellsFor(sowing) {
  const plants = sowing.plants.filter(inContainer)
  const count = slotCount(sowing.container)
  if (!count) return plants.map(p => ({ key: p.id, plant: p }))
  const bySlot = new Map()
  for (const p of plants) for (const n of p.slots || []) bySlot.set(n, p)
  const cells = Array.from({ length: count }, (_, i) => ({ key: `s${i + 1}`, slot: i + 1, plant: bySlot.get(i + 1) || null }))
  // Plantor utan plats (äldre sådder) läggs sist så att de inte försvinner.
  const placed = new Set(bySlot.values())
  return cells.concat(plants.filter(p => !placed.has(p)).map(p => ({ key: p.id, plant: p })))
}

function ContainerCard({ sowing, allPlants, todayIso, imageIndex, onOpenSeed, onSaved }) {
  const [selected, setSelected] = useState(null)   // plantans id, efter ett tryck
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const day = dayOf(sowing.sown_date, todayIso)
  const cells = cellsFor(sowing)
  const plants = sowing.plants.filter(inContainer)
  const grown = plants.filter(hasGerminated).length
  const chosen = plants.find(p => p.id === selected) || null

  // Hela resan: samma frö sått samma dag, också i andra kärl.
  async function save(plant, germinated) {
    setBusy(true); setError('')
    try {
      const journey = sameJourney(allPlants, plant)
      if (germinated) await setJourneyStep(journey, 'germinate', true, todayIso)
      else await setJourneyPhase({ plants: journey, seedId: plant.seed_id }, 'seed', todayIso)
      await onSaved()
    } catch { setError('Det gick inte att spara.') }
    setBusy(false)
  }

  // Bilden är knappen: ett väntande frö markeras som grott direkt. Ett frö som
  // redan grott ändras inte av ett tryck, raden under visar bara vad som gäller.
  function tap(plant) {
    if (busy) return
    setSelected(plant.id)
    if (day >= 0 && !hasGerminated(plant)) save(plant, true)
  }

  const places = plant => sameJourney(allPlants, plant).reduce((n, p) => n + Math.max(1, p.slots?.length || 0), 0)
  const rowText = plant => {
    if (day < 0) return `${plant.seed.name} är planerad till ${dayText(sowing.sown_date)}.`
    if (!hasGerminated(plant)) return `${plant.seed.name} väntar.`
    const n = places(plant)
    return `${plant.seed.name} har grott${n > 1 ? `, alla ${n} platser` : ''}.`
  }

  return (
    <article className="card tray-card">
      <header style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <MarkDot color={sowing.container.color} large />
        <div style={{ minWidth: 0 }}>
          <h3 className="t-heading-s" style={{ margin: 0 }}>{containerLabel(sowing.container)}</h3>
          <span className="t-caption" style={{ color: 'var(--text-muted)' }}>
            {day > 0 ? `Dag ${day}` : day === 0 ? 'Sått i dag' : 'Planerad'} · sått {dayText(sowing.sown_date)}
            {plants.length > 0 && ` · ${grown} av ${plants.length} grott`}
          </span>
        </div>
      </header>

      <div className="tray" role="list" aria-label={`Platserna i ${containerLabel(sowing.container)}`}>
        {cells.map(c => {
          if (!c.plant) {
            return <div key={c.key} role="listitem" className="tray__cell tray__cell--empty"><span className="tray__no">{c.slot}</span></div>
          }
          const g = hasGerminated(c.plant)
          const phase = PHASES.find(x => x.id === phaseOf([c.plant]))
          const where = c.slot ? `Plats ${c.slot}: ` : ''
          const label = g
            ? `${where}${c.plant.seed.name}, ${phase?.label.toLowerCase() || 'har grott'}`
            : `${where}${c.plant.seed.name}, väntar.${day >= 0 ? ' Tryck när den har grott.' : ''}`
          return (
            <div key={c.key} role="listitem">
              <button type="button" className={`tray__cell${g ? ' tray__cell--grown' : ''}`} aria-label={label}
                aria-pressed={selected === c.plant.id} aria-busy={busy && selected === c.plant.id} onClick={() => tap(c.plant)}>
                <SeedImage image={imageIndex && imageFor(c.plant.seed, imageIndex)} name="" className="tray__image" />
                {c.slot && <span className="tray__no">{c.slot}</span>}
                {g && <span className="tray__sprout"><Icon name={phase?.icon || 'seedling'} size={14} color="currentColor" /></span>}
              </button>
            </div>
          )
        })}
      </div>

      {chosen ? (
        <UndoRow text={rowText(chosen)} busy={busy}
          onUndo={day >= 0 && hasGerminated(chosen) ? () => save(chosen, false) : null}
          undoLabel={busy ? 'Sparar …' : 'Ångra'}>
          <Button variant="link" onClick={() => onOpenSeed?.({ ...chosen.seed, _journey: journeyKey(chosen) })}>Fröets sida</Button>
          <Button variant="link" onClick={() => setSelected(null)}>Klar</Button>
        </UndoRow>
      ) : (
        <p className="t-small tray-card__wait">{waitingText(sowing, todayIso)}</p>
      )}
      {error && <p role="alert" className="t-small" style={{ color: 'var(--danger-text)', margin: 0 }}>{error}</p>}
    </article>
  )
}

export default function ContainerCards({ onOpenSeed, onChange, reloadKey }) {
  const todayIso = isoDate(new Date())
  const [sowings, setSowings] = useState([])
  const [imageIndex, setImageIndex] = useState(null)

  useEffect(() => { loadImageIndex().then(setImageIndex).catch(() => {}) }, [])
  useEffect(() => {
    let live = true
    loadActiveSowings().then(s => { if (live) setSowings(s) }).catch(() => {})
    return () => { live = false }
  }, [reloadKey])

  async function saved() {
    if (onChange) await onChange()
    else setSowings(await loadActiveSowings())
  }

  if (!sowings.length) return null
  const allPlants = sowings.flatMap(s => s.plants)
  const anyImage = imageIndex && sowings.some(s => s.plants.some(p => imageFor(p.seed, imageIndex)))

  return (
    <section style={{ display: 'grid', gap: '10px' }}>
      <SectionLabel style={{ margin: 0 }}>I kärlen</SectionLabel>
      <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>Tryck på fröet som tittat fram.</p>
      {sowings.map(s => (
        <ContainerCard key={s.id} sowing={s} allPlants={allPlants} todayIso={todayIso} imageIndex={imageIndex} onOpenSeed={onOpenSeed} onSaved={saved} />
      ))}
      {anyImage && <AiNote>Illustrationerna är gjorda med AI, i Ernst Haeckels manér.</AiNote>}
    </section>
  )
}
