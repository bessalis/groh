// Lilla akademin (fas 3): användarens egna fröer som lektioner, grupperade efter
// växtfamilj. Familjen kommer ur Wikidata (CC0) och hämtas utan AI. Lektionstexten
// (ursprung, historia, jord) är ett AI-utkast som skrivs en gång per art när någon
// öppnar lektionen, och sparas och delas i species_lessons.

import { supabase } from './supabase'
import { callAi } from './api'
import { loadImageIndex } from './seedImages'
import { COMMON_FAMILIES } from './academyContent'

const normalize = v => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim()
const FACTS = 'key, species, swedish_name, family, family_sv, wikidata_id, family_source, family_checked_at, frost_sensitive, requires_pretreatment, pretreatment_note, status'
export const NO_FAMILY = '__none__'

/** Artens namn i appen: svenskt namn, annars fröets namn, annars latin. */
export const titleOf = s => s.swedish_name || s.seeds?.[0]?.name || s.species

function speciesKeyFor(seed, names) {
  if (seed.variety_key) return seed.variety_key.split('|')[0]
  const latin = normalize(seed.species)
  return (latin && names.get(latin)) || names.get(normalize(seed.name)) || latin || null
}

const capitalize = s => (s ? s[0].toUpperCase() + s.slice(1) : s)

/**
 * Användarens arter (fröer som inte ligger i komposten), med familj.
 * Svarar { families: [{ id, name, latin, species: [...] }], unknown: [seed] }.
 */
export async function loadAcademy() {
  const [{ data: seeds, error }, idx] = await Promise.all([
    supabase.from('seeds').select('*').eq('is_archived', false).order('name'),
    loadImageIndex(),
  ])
  if (error) throw error

  const byKey = new Map()
  for (const seed of seeds || []) {
    const key = speciesKeyFor(seed, idx.names)
    if (!key) continue
    if (!byKey.has(key)) byKey.set(key, [])
    byKey.get(key).push(seed)
  }

  let facts = []
  if (byKey.size) {
    const { data } = await supabase.from('plant_facts').select(FACTS).in('key', [...byKey.keys()])
    facts = data || []
  }

  // Familjen hämtas ur Wikidata för arter som inte kollats än (ingen AI).
  const unchecked = facts.filter(f => !f.family_checked_at).map(f => f.key)
  if (unchecked.length) {
    try {
      const res = await callAi('/api/lesson', { action: 'families', keys: unchecked })
      for (const f of facts) Object.assign(f, res.families?.[f.key] || {})
    } catch (e) {
      console.warn('Kunde inte hämta familjer', e)
    }
  }

  const factByKey = new Map(facts.map(f => [f.key, f]))
  const groups = new Map()
  const unknown = []
  for (const [key, list] of byKey) {
    const f = factByKey.get(key)
    if (!f) { unknown.push(...list); continue }
    const id = f.family || NO_FAMILY
    if (!groups.has(id)) groups.set(id, { id, name: capitalize(f.family_sv) || f.family || 'Familj saknas än', latin: f.family || null, species: [] })
    groups.get(id).species.push({ ...f, seeds: list })
  }
  for (const seed of seeds || []) if (!speciesKeyFor(seed, idx.names)) unknown.push(seed)

  const families = [...groups.values()]
    .map(g => ({ ...g, species: g.species.sort((a, b) => (a.swedish_name || a.species).localeCompare(b.swedish_name || b.species, 'sv')) }))
    .sort((a, b) => (a.id === NO_FAMILY) - (b.id === NO_FAMILY) || b.species.length - a.species.length || a.name.localeCompare(b.name, 'sv'))
  return { families, unknown }
}

/** Lektionen för en art: den sparade, annars skrivs ett AI-utkast (räknas mot AI-taket). */
export async function loadLesson(key) {
  const { data } = await supabase.from('species_lessons').select('key, origin, history, soil, status').eq('key', key).maybeSingle()
  if (data) return data
  const res = await callAi('/api/lesson', { action: 'lesson', key })
  return res.lesson
}

// ── Framsteg ───────────────────────────────────────────────────────────────
// Sparas på kontot i user_metadata.academy: { read: [kapitel-id], cards: {
// artnyckel: [låda 1–5, 'YYYY-MM-DD'] } }. Litet, och raderas med kontot.

export async function loadProgress() {
  const { data } = await supabase.auth.getUser()
  const a = data?.user?.user_metadata?.academy || {}
  return { read: Array.isArray(a.read) ? a.read : [], cards: a.cards && typeof a.cards === 'object' ? a.cards : {} }
}

async function saveProgress(progress) {
  const { error } = await supabase.auth.updateUser({ data: { academy: progress } })
  if (error) throw error
  return progress
}

export function markChapterRead(progress, id) {
  if (progress.read.includes(id)) return Promise.resolve(progress)
  return saveProgress({ ...progress, read: [...progress.read, id].sort((a, b) => a - b) })
}

// ── Växtkännedom: familjerna med upprepning ───────────────────────────────
// Leitnerlådor: rätt svar flyttar arten en låda upp och längre till nästa gång,
// fel svar tillbaka till första lådan. Dagar till nästa gång per låda:
const INTERVAL = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 14 }
const today = () => new Date().toLocaleDateString('sv-SE')
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE') }

export function isDue(card, day = today()) {
  if (!card) return true
  const [box, last] = card
  return addDays(last, INTERVAL[box] ?? 0) <= day
}

const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

/** Frågor för en övningsstund: arter med känd familj, de som är dags först. */
export function buildDrill(families, progress, size = 5) {
  const species = families.filter(f => f.id !== NO_FAMILY).flatMap(f => f.species.map(s => ({ ...s, familyName: f.name, familyLatin: f.latin })))
  if (!species.length) return []
  const due = shuffle(species.filter(s => isDue(progress.cards[s.key])))
  const rest = shuffle(species.filter(s => !isDue(progress.cards[s.key])))
  const picked = [...due, ...rest].slice(0, Math.min(size, species.length))
  const own = families.filter(f => f.id !== NO_FAMILY).map(f => ({ latin: f.latin, name: f.name }))
  const pool = [...own, ...COMMON_FAMILIES.filter(c => !own.some(o => o.latin === c.latin))]
  return picked.map(s => {
    const wrong = shuffle(pool.filter(p => p.latin !== s.familyLatin)).slice(0, 2)
    return { species: s, options: shuffle([{ latin: s.familyLatin, name: s.familyName }, ...wrong]), answer: s.familyLatin }
  })
}

/** Sparar svaren från en övningsstund på en gång. */
export function saveDrill(progress, results) {
  const cards = { ...progress.cards }
  for (const { key, correct } of results) {
    const box = cards[key]?.[0] || 1
    cards[key] = [correct ? Math.min(box + 1, 5) : 1, today()]
  }
  return saveProgress({ ...progress, cards })
}

/** Hur många arter som sitter (låda 4–5) av alla med känd familj. */
export function masteredCount(families, progress) {
  return families.filter(f => f.id !== NO_FAMILY).flatMap(f => f.species).filter(s => (progress.cards[s.key]?.[0] || 0) >= 4).length
}
