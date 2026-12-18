// Årets sådd: vad som ska göras nu och framåt, och vilka fröer som ska sås i år.
// Nås från Planera på startsidan. Stegen räknas ut i lib/timeline.js.

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Button, SectionLabel, AiNote } from '../components/ui'
import { ROMAN } from '../lib/zone'
import { lastFrost, isoDate, TEMPLATES, STEP_LABELS } from '../lib/timeline'
import { currentSeason, frostSettings, loadSeason, timelineFor, nextStep, markDone, undoDone, suggestionFor, addToSeason, addByName } from '../lib/sowing'
import UndoRow from '../components/UndoRow'
import ContainerCards from '../components/ContainerCards'
import SeedImage from '../components/SeedImage'
import { loadImageIndex, imageFor } from '../lib/seedImages'
import '../styles/containers.css'

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
const dayText = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' })
const SOON_DAYS = 7

function whenText(iso, todayIso) {
  const diff = Math.round((new Date(`${iso}T12:00:00Z`) - new Date(`${todayIso}T12:00:00Z`)) / 86400000)
  if (diff === 0) return 'i dag'
  if (diff === 1) return 'i morgon'
  if (diff === -1) return 'i går'
  if (diff < 0) return `för ${-diff} dagar sedan`
  if (diff <= SOON_DAYS) return `om ${diff} dagar`
  return dayText(iso)
}

export default function SowingPlan({ onOpenSeed, onSowingDay }) {
  const season = currentSeason()
  const todayIso = isoDate(new Date())
  const [frost, setFrost] = useState(null)
  const [plants, setPlants] = useState(null)
  const [tick, setTick] = useState(0)
  const [imageIndex, setImageIndex] = useState(null)
  useEffect(() => { loadImageIndex().then(setImageIndex).catch(() => {}) }, [])
  const [candidates, setCandidates] = useState([])
  const [picked, setPicked] = useState(new Set())
  const [busy, setBusy] = useState('')
  const [lastDone, setLastDone] = useState(null)   // { plant, step, text } för Ångra
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')
  const [added, setAdded] = useState('')

  const load = async () => {
    const [f, season_, seeds] = await Promise.all([
      frostSettings(),
      loadSeason(season),
      supabase.from('seeds').select('*').eq('is_archived', false).order('name'),
    ])
    const planned = new Set(season_.map(p => p.seed_id))
    return { f, season_, free: (seeds.data || []).filter(s => !planned.has(s.id)) }
  }
  async function reload() {
    const r = await load()
    setFrost(r.f); setPlants(r.season_); setCandidates(r.free); setTick(t => t + 1)
  }
  useEffect(() => {
    let live = true
    load().then(r => { if (live) { setFrost(r.f); setPlants(r.season_); setCandidates(r.free) } })
      .catch(() => { if (live) { setPlants([]); setError('Årets sådd gick inte att hämta.') } })
    return () => { live = false }
  }, [])   // eslint-disable-line react-hooks/exhaustive-deps

  // Bilden är knappen: tryck på fröet så är steget gjort, med Ångra under.
  async function done(plant, step, label) {
    if (busy) return
    setBusy(plant.id); setError('')
    try {
      await markDone(plant, step, todayIso)
      setLastDone({ plant, step, text: `${label} ${plant.seed.name}: gjort i dag.` })
      await reload()
    } catch { setError('Det gick inte att spara.') }
    setBusy('')
  }

  async function undo() {
    if (!lastDone || busy) return
    setBusy('undo'); setError('')
    try { await undoDone(lastDone.plant, lastDone.step); setLastDone(null); await reload() } catch { setError('Det gick inte att ångra.') }
    setBusy('')
  }

  async function addPicked() {
    setBusy('add'); setError('')
    try {
      for (const seed of candidates.filter(s => picked.has(s.id))) {
        await addToSeason(seed, suggestionFor(seed, null, frost, { season }), season)
      }
      setPicked(new Set())
      await reload()
    } catch { setError('Alla fröer kunde inte läggas till. Försök igen.') }
    setBusy('')
  }

  // Snabbväg: en gröda med bara namnet, utan att gå via Lägg till frö.
  async function addNamed(e) {
    e.preventDefault()
    if (!newName.trim() || busy) return
    setBusy('named'); setError(''); setAdded('')
    try {
      const seed = await addByName(newName, frost, season)
      setNewName(''); setAdded(`${seed.name} är med i årets sådd.`)
      await reload()
    } catch { setError('Det gick inte att lägga till. Försök igen.') }
    setBusy('')
  }

  if (!plants || !frost) {
    return <p role="status" className="t-body" style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>Hämtar årets sådd …</p>
  }

  // Nästa steg per plantering, sorterat på datum.
  const rows = plants.map(p => {
    const timeline = timelineFor(p, p.seed, p.variety, frost)
    return { plant: p, next: nextStep(timeline), timeline }
  })
  // Groningen följs per kärl (I kärlen), så den visas inte en gång till här.
  const active = rows.filter(r => r.next && !(r.plant.sowing_id && r.next.step === 'germinate')).sort((a, b) => a.next.date.localeCompare(b.next.date))
  // I dag: det som ska göras i dag eller redan borde ha gjorts. Bara här bockar man av (tryck på fröet).
  const now = active.filter(r => r.next.date <= todayIso)
  const later = active.filter(r => r.next.date > todayIso)
  // Såkalendern: per månad, och inom månaden samma datum och steg samlade.
  const byMonth = later.reduce((acc, r) => {
    const m = Number(r.next.date.slice(5, 7)) - 1
    const month = (acc[m] ||= {})
    const key = `${r.next.date}|${r.next.step}`
    ;(month[key] ||= { date: r.next.date, step: r.next.step, rows: [] }).rows.push(r)
    return acc
  }, {})
  const finished = rows.filter(r => !r.next)
  const frostDate = lastFrost(season, frost)

  const Thumb = ({ seed }) => (
    <SeedImage image={imageIndex && imageFor(seed, imageIndex)} name="" className="seed-row__image" />
  )
  const anyImage = imageIndex && rows.some(r => imageFor(r.plant.seed, imageIndex))

  return (
    <div style={{ maxWidth: '390px', margin: '0 auto', padding: '24px 16px calc(100px + env(safe-area-inset-bottom))', display: 'grid', gap: '16px' }}>
      <div>
        <h1 className="t-display-m" style={{ margin: '0 0 4px' }}>Årets sådd</h1>
        <p className="t-small" style={{ color: 'var(--text-muted)', margin: 0 }}>
          Sista frost runt {dayText(isoDate(frostDate))} {frost.override ? '(ditt eget datum)' : `(ungefär för zon ${ROMAN[frost.zone]})`}. Ändra under Profil.
        </p>
      </div>

      <Button variant="primary" full large onClick={onSowingDay}>Sådag</Button>

      {error && <p role="alert" className="t-small" style={{ color: 'var(--danger-text)', margin: 0 }}>{error}</p>}

      <ContainerCards onOpenSeed={onOpenSeed} onChange={reload} reloadKey={tick} />

      {plants.length === 0 && (
        <p className="t-body" style={{ margin: 0 }}>Inget i årets sådd än. Välj fröer nedan, så får de en tidslinje.</p>
      )}

      {(now.length > 0 || lastDone) && (
        <section className="card card--soft" style={{ display: 'grid', gap: '10px' }}>
          <SectionLabel style={{ margin: 0 }}>I dag</SectionLabel>
          {now.length > 0 && <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>Tryck på fröet när du har gjort det.</p>}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '10px' }}>
            {now.map(r => (
              <li key={r.plant.id} className="today-row">
                <button type="button" className="check-thumb" aria-busy={busy === r.plant.id} disabled={Boolean(busy)}
                  aria-label={`${r.next.label} ${r.plant.seed.name}: markera som gjort i dag`} onClick={() => done(r.plant, r.next.step, r.next.label)}>
                  <Thumb seed={r.plant.seed} />
                  <span className="check-thumb__ring" aria-hidden="true">{busy === r.plant.id ? '✓' : ''}</span>
                </button>
                <button type="button" className="seed-row" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }} onClick={() => onOpenSeed?.(r.plant.seed)}>
                  <span style={{ minWidth: 0 }}>
                    <span className="t-body" style={{ display: 'block' }}>{r.plant.seed.name}</span>
                    <span className="t-caption" style={{ color: 'var(--text-muted)' }}>{r.next.label} {whenText(r.next.date, todayIso)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {now.length === 0 && <p className="t-small" style={{ margin: 0 }}>Allt för i dag är gjort.</p>}
          {lastDone && <UndoRow text={lastDone.text} onUndo={undo} busy={busy === 'undo'} />}
        </section>
      )}

      {Object.keys(byMonth).length > 0 && (
        <section style={{ display: 'grid', gap: '10px' }}>
          <div>
            <h2 className="t-heading" style={{ margin: 0 }}>Såkalender</h2>
            <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>Det som väntar framåt, samma dag samlat.</p>
          </div>
          {Object.entries(byMonth).map(([m, groups]) => (
            <section key={m} className="card" style={{ display: 'grid', gap: '12px' }}>
              <SectionLabel as="h3" style={{ margin: 0 }}>{MONTHS[m]}</SectionLabel>
              {Object.values(groups).map(g => (
                <div key={`${g.date}${g.step}`} className="date-group">
                  <span className="date-group__head">{STEP_LABELS[g.step]} {dayText(g.date)}</span>
                  {g.rows.map(r => (
                    <button key={r.plant.id} type="button" className="seed-row" onClick={() => onOpenSeed?.(r.plant.seed)}>
                      <Thumb seed={r.plant.seed} />
                      <span className="t-body" style={{ minWidth: 0 }}>{r.plant.seed.name}</span>
                    </button>
                  ))}
                </div>
              ))}
            </section>
          ))}
        </section>
      )}

      {anyImage && <AiNote>Illustrationerna är gjorda med AI, i Ernst Haeckels manér.</AiNote>}

      {finished.length > 0 && (
        <p className="t-small" style={{ color: 'var(--text-muted)', margin: 0 }}>
          Klara med alla steg: {finished.map(r => r.plant.seed.name).join(', ')}.
        </p>
      )}

      {candidates.length > 0 && (
        <section className="card" style={{ display: 'grid', gap: '10px' }}>
          <SectionLabel style={{ margin: 0 }}>Välj fröer att så {season}</SectionLabel>
          <p className="t-caption" style={{ color: 'var(--text-muted)', margin: 0 }}>
            Varje frö får ett förslag på hur och när utifrån påsen. Du kan ändra på fröets sida.
          </p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '6px' }}>
            {candidates.map(seed => {
              const s = suggestionFor(seed, null, frost, { season })
              const id = `pick-${seed.id}`
              return (
                <li key={seed.id}>
                  <label htmlFor={id} style={{ display: 'grid', gridTemplateColumns: '24px minmax(0, 1fr)', gap: '10px', alignItems: 'start', cursor: 'pointer', minHeight: '44px' }}>
                    <input id={id} type="checkbox" checked={picked.has(seed.id)} style={{ width: '20px', height: '20px', marginTop: '2px' }}
                      onChange={e => setPicked(prev => { const n = new Set(prev); if (e.target.checked) n.add(seed.id); else n.delete(seed.id); return n })} />
                    <span>
                      <span className="t-body" style={{ display: 'block' }}>{seed.name}</span>
                      <span className="t-caption" style={{ color: 'var(--text-muted)' }}>{TEMPLATES[s.template].label}, {s.template === 'bulb' ? 'sätt' : 'så'} runt {dayText(s.start)}</span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
          <Button variant="primary" full onClick={addPicked} disabled={!picked.size || Boolean(busy)}>
            {busy === 'add' ? 'Lägger till …' : picked.size ? `Lägg till ${picked.size} ${picked.size === 1 ? 'frö' : 'fröer'}` : 'Välj fröer ovan'}
          </Button>
        </section>
      )}

      <form className="card" onSubmit={addNamed} style={{ display: 'grid', gap: '10px' }}>
        <SectionLabel style={{ margin: 0 }}>Saknas något?</SectionLabel>
        <div className="field">
          <label className="field-label" htmlFor="add-by-name">Gröda att så {season}</label>
          <input id="add-by-name" className="field-input" type="text" autoComplete="off" value={newName}
            onChange={e => { setNewName(e.target.value); setAdded('') }} placeholder="Till exempel sockerärta" />
          <span className="field-hint">Det räcker med namnet. Du kan fylla i resten på fröets sida.</span>
        </div>
        <Button type="submit" full disabled={!newName.trim() || Boolean(busy)}>
          {busy === 'named' ? 'Lägger till …' : 'Lägg till i årets sådd'}
        </Button>
        {added && <p role="status" className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>{added}</p>}
      </form>
    </div>
  )
}
