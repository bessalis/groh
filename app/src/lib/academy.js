// Lilla akademin (fas 3): användarens egna fröer som lektioner, grupperade efter
// växtfamilj. Familjen kommer ur Wikidata (CC0) och hämtas utan AI. Lektionstexten
// (ursprung, historia, jord) är ett AI-utkast som skrivs en gång per art när någon
// öppnar lektionen, och sparas och delas i species_lessons.

import { supabase } from './supabase'
import { callAi } from './api'
import { loadImageIndex } from './seedImages'

const normalize = v => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim()
const FACTS = 'key, species, swedish_name, family, family_sv, wikidata_id, family_source, family_checked_at, status'
export const NO_FAMILY = '__none__'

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
