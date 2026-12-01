// Vad en samlad påminnelse ska innehålla (fas 2). Ren uträkning utan databas,
// används av serverfunktionerna send-reminders och push-test.
//
// Varje del kommer bara med när den är aktuell:
//   - Tidslinjens steg: nästa steg per plantering som är dags eller försenat
//     (högst två veckor). Groningskollen är steget "gror" efter sådden, så den
//     finns bara när något ligger sått och väntar, alltså under såperioden.
//   - Månadens säsongstips (sparat per zon och månad, ingen ny AI): bara i
//     månadens första påminnelse.
// Är inget aktuellt blir det ingen notis.
//
// Veckovis: steg från två veckor bakåt till sex dagar framåt.
// Daglig: bara de dagar något är dags just i dag; försenat följer med då.

import { timelineFor, nextStep } from './plantTimeline.js'

const DAY = 86400000
const OVERDUE_DAYS = 14

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

// I den ordning de står i notisen.
const STEP_TEXT = {
  sow: n => `Så ${n}`,
  plant_bulb: n => `Sätt ${n}`,
  germinate: n => `Har ${n} grott?`,
  sprout: n => `Har ${n} spirat?`,
  pot_up: n => `Skola om ${n}`,
  thin: n => `Gallra ${n}`,
  harden_off: n => `Börja härda av ${n}`,
  plant_out: n => `Plantera ut ${n}`,
}
const STEP_ORDER = Object.keys(STEP_TEXT)

const shift = (isoDay, days) => new Date(Date.parse(isoDay) + days * DAY).toISOString().slice(0, 10)

// "Tomat" blir "tomat" mitt i en mening; sortnamn och förkortningar lämnas.
const inSentence = name => (/^\p{Lu}\p{Ll}/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name)

function nameList(names) {
  const unique = [...new Set(names.map(inSentence))]
  const shown = unique.slice(0, 3)
  const rest = unique.length - shown.length
  if (rest > 0) return `${shown.join(', ')} och ${rest} till`
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} och ${shown.at(-1)}` : shown[0]
}

// Första meningen i säsongstexten räcker i en notis.
function firstSentence(text) {
  const t = String(text || '').trim()
  const m = t.match(/^.*?[.!?](\s|$)/)
  return (m ? m[0] : t).trim().slice(0, 160)
}

/** Ska månadens tips med i dag? Bara i månadens första påminnelse. */
export function isFirstOfMonth(today, cadence) {
  const day = Number(today.slice(8, 10))
  return cadence === 'daily' ? day === 1 : day <= 7
}

/**
 * plants: [{ season, template, plant_steps, seed, variety }]
 * today: 'YYYY-MM-DD' i svensk tid. cadence: 'weekly' | 'daily'.
 * tip: säsongstipset ({ season_text }) eller null.
 * Svarar { title, body, steps } eller null om inget är aktuellt.
 */
export function buildDigest({ plants, frostCtx, today, cadence = 'weekly', tip = null }) {
  const from = shift(today, -OVERDUE_DAYS)
  const to = cadence === 'daily' ? today : shift(today, 6)

  const due = new Map()   // steg → { names, dueToday }
  for (const plant of plants) {
    if (!plant.seed || plant.seed.is_archived || !plant.template) continue
    const next = nextStep(timelineFor(plant, plant.seed, plant.variety, frostCtx))
    if (!next || !STEP_TEXT[next.step] || next.date < from || next.date > to) continue
    const entry = due.get(next.step) || { names: [], dueToday: false }
    entry.names.push(plant.seed.name || 'ett frö')
    if (next.date === today) entry.dueToday = true
    due.set(next.step, entry)
  }

  // Daglig: hör av dig bara när något är dags just i dag.
  const anyToday = [...due.values()].some(e => e.dueToday)
  const stepsCount = cadence === 'daily' && !anyToday ? 0 : due.size
  const lines = stepsCount
    ? STEP_ORDER.filter(s => due.has(s)).map(s => STEP_TEXT[s](nameList(due.get(s).names)))
    : []

  const tipLine = tip?.season_text && isFirstOfMonth(today, cadence)
    ? `Månadens tips, skrivet med AI: ${firstSentence(tip.season_text)}`
    : null

  if (!lines.length && !tipLine) return null

  const month = MONTHS[Number(today.slice(5, 7)) - 1]
  const title = lines.length
    ? (cadence === 'daily' ? 'I dag i odlingen' : 'Veckan i odlingen')
    : `${month[0].toUpperCase()}${month.slice(1)} i odlingen`
  return { title, body: [...lines, tipLine].filter(Boolean).join('\n'), steps: lines.length }
}
