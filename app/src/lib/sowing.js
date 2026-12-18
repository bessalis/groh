// Årets sådd (fas 2): vilka fröer som ska sås en säsong, och stegen i deras
// tidslinje. En rad i plants per frö och säsong, det som hänt i plant_steps.
// Planerade datum räknas ut i lib/timeline.js och sparas inte.
// Se supabase/migrations/20261127090000_sowing_plan.sql.

import { supabase } from './supabase'
import { sowingFor } from './packet'
import { readZone } from './zone'
import { lastFrost, suggestStart, suggestTemplate, isoDate, TEMPLATES } from './timeline'
import { currentSeason } from './plantTimeline'
import { norm } from './duplicates'

export { currentSeason }

const VARIETY_COLUMNS = 'key, sow_indoor_months, sow_outdoor_months, days_to_germination_min, days_to_germination_max, sowing_depth_cm, light_germination'

// Fröets fas följer tidslinjen, så att startsidan och kalendern stämmer.
const PHASE_AFTER = { sow: 'seed', plant_bulb: 'seed', germinate: 'seedling', sprout: 'seedling', pot_up: 'seedling', harden_off: 'seedling', thin: 'growing', plant_out: 'growing', mature: 'mature' }

/** Användarens frostinställning: zon och eventuellt eget datum ('MM-DD'). */
export async function frostSettings() {
  const { data } = await supabase.auth.getUser()
  const user = data?.user
  return { zone: readZone(user).zone, override: user?.user_metadata?.last_frost || null }
}

export async function saveFrostOverride(monthDay) {
  const { error } = await supabase.auth.updateUser({ data: { last_frost: monthDay || null } })
  if (error) throw error
}

export async function varietiesFor(seeds) {
  const keys = [...new Set(seeds.map(s => s.variety_key).filter(Boolean))]
  if (!keys.length) return new Map()
  const { data } = await supabase.from('plant_varieties').select(VARIETY_COLUMNS).in('key', keys)
  return new Map((data || []).map(v => [v.key, v]))
}

/** Säsongens planteringar med frö och steg. */
export async function loadSeason(season = currentSeason()) {
  const { data, error } = await supabase.from('plants')
    .select('id, seed_id, season, template, plant_steps(step, planned_date, done_date, note), seeds(*)')
    .eq('season', season).not('template', 'is', null)
  if (error) throw error
  const plants = (data || []).filter(p => p.seeds && !p.seeds.is_archived)
  const varieties = await varietiesFor(plants.map(p => p.seeds))
  return plants.map(p => ({ ...p, seed: p.seeds, variety: varieties.get(p.seeds.variety_key) || null }))
}

/** Planteringen för ett frö den här säsongen, eller null. */
export async function plantForSeed(seedId, season = currentSeason()) {
  const { data } = await supabase.from('plants')
    .select('id, seed_id, season, template, plant_steps(step, planned_date, done_date, note)')
    .eq('seed_id', seedId).eq('season', season).not('template', 'is', null)
    .order('created_at', { ascending: true }).limit(1)
  return data?.[0] || null
}

/** Förslag för ett frö: mall och första datum. */
export function suggestionFor(seed, variety, frostCtx, { season = currentSeason(), category } = {}) {
  const { values } = sowingFor(seed, variety)
  const template = suggestTemplate(values, { category })
  const frost = lastFrost(season, frostCtx)
  const start = suggestStart(template, values, { year: season, frost, frostSensitive: Boolean(seed.frost_sensitive) })
  return { template, start: isoDate(start) }
}

export async function addToSeason(seed, { template, start }, season = currentSeason()) {
  // Redan med i säsongen (t.ex. dubbeltryck eller två flikar): lägg inte till igen.
  const existing = await plantForSeed(seed.id, season)
  if (existing) return existing.id
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase.from('plants')
    .insert({ user_id: user.id, seed_id: seed.id, season, template, sown_date: null })
    .select('id').single()
  if (error) throw error
  const first = TEMPLATES[template].steps[0]
  const { error: stepErr } = await supabase.from('plant_steps').insert({ plant_id: data.id, step: first, planned_date: start })
  if (stepErr) throw stepErr
  return data.id
}

/**
 * Snabbväg i Årets sådd: lägg till en gröda med bara namnet. Om fröerna finns
 * i verkligheten är odlarens sak; det viktiga är att påminnelserna kommer.
 * Finns redan ett frö med samma namn (inte i komposten) används det i stället.
 * Sådata saknas, så förslaget blir standardmallen; fröets sida kopplar arten
 * som för andra fröer inlagda för hand.
 */
export async function addByName(name, frostCtx, season = currentSeason()) {
  const clean = name.trim()
  if (!clean) throw new Error('empty name')
  const { data: mine, error: readErr } = await supabase.from('seeds')
    .select('*').eq('is_archived', false)
  if (readErr) throw readErr
  let seed = (mine || []).find(s => norm(s.name) === norm(clean) && !s.cultivar)
    || (mine || []).find(s => norm(s.name) === norm(clean))
  if (!seed) {
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('seeds')
      .insert({ name: clean, user_id: user.id, is_archived: false, source: 'manual' })
      .select('*').single()
    if (error) throw error
    seed = data
  }
  await addToSeason(seed, suggestionFor(seed, null, frostCtx, { season }), season)
  return seed
}

export async function removeFromSeason(plantId) {
  const { error } = await supabase.from('plants').delete().eq('id', plantId)
  if (error) throw error
}

async function saveStep(plantId, step, fields) {
  const { error } = await supabase.from('plant_steps')
    .upsert({ plant_id: plantId, step, ...fields }, { onConflict: 'plant_id,step' })
  if (error) throw error
}

/** Markera ett steg som gjort (datum = i dag om inget anges). Uppdaterar fröets fas. */
export async function markDone(plant, step, date = isoDate(new Date())) {
  await saveStep(plant.id, step, { done_date: date })
  const patch = { current_phase: PHASE_AFTER[step] }
  if (step === 'sow' || step === 'plant_bulb') patch.sown_date = date
  await supabase.from('seeds').update(patch).eq('id', plant.seed_id)
}

export async function undoDone(plant, step) {
  await saveStep(plant.id, step, { done_date: null })
}

export async function movePlanned(plant, step, date) {
  await saveStep(plant.id, step, { planned_date: date || null })
}

export { timelineFor, nextStep } from './plantTimeline'

/**
 * Sådd utan kärl (friland eller när man inte vill hålla reda på kärl): ingen
 * rad i sowings, bara sådd-steget på årets planta. Finns fröet redan i årets
 * sådd men inte sått används den raden, annars läggs det till med föreslagen mall.
 * entries = [{ seed }].
 */
export async function sowWithoutContainer({ date, entries, frost, season = currentSeason(new Date(`${date}T12:00:00Z`)) }) {
  const { data: { user } } = await supabase.auth.getUser()
  for (const { seed } of entries) {
    const { data: existing } = await supabase.from('plants')
      .select('id, seed_id, template, plant_steps(step, done_date)').eq('seed_id', seed.id).eq('season', season)
      .not('template', 'is', null).order('created_at', { ascending: true })
    const unsown = (existing || []).find(p => !(p.plant_steps || []).some(s => (s.step === 'sow' || s.step === 'plant_bulb') && s.done_date))
    let plant = unsown
    if (!plant) {
      const template = suggestionFor(seed, null, frost, { season }).template
      const { data: created, error } = await supabase.from('plants')
        .insert({ user_id: user.id, seed_id: seed.id, season, template })
        .select('id, seed_id, template').single()
      if (error) throw error
      plant = created
    }
    await markDone(plant, plant.template === 'bulb' ? 'plant_bulb' : 'sow', date)
  }
}
