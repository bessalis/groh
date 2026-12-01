// Tidslinjen för en plantering, utan databas. Används av appen (lib/sowing.js)
// och av serverfunktionen som skickar påminnelser, så att båda räknar likadant.

import { sowingFor } from './packet.js'
import { buildTimeline, lastFrost, suggestStart, isoDate, TEMPLATES } from './timeline.js'

/** Tidslinjen för en plantering. */
export function timelineFor(plant, seed, variety, frostCtx) {
  const { values } = sowingFor(seed, variety)
  const frost = lastFrost(plant.season, frostCtx)
  const steps = plant.plant_steps || []
  const done = Object.fromEntries(steps.filter(s => s.done_date).map(s => [s.step, s.done_date]))
  const moved = Object.fromEntries(steps.filter(s => s.planned_date).map(s => [s.step, s.planned_date]))
  const first = TEMPLATES[plant.template].steps[0]
  const start = done[first] || moved[first] || isoDate(suggestStart(plant.template, values, { year: plant.season, frost, frostSensitive: Boolean(seed.frost_sensitive) }))
  return buildTimeline({ template: plant.template, start, values, frost, frostSensitive: Boolean(seed.frost_sensitive), done, moved })
}

/** Nästa steg som inte är gjort, eller null när allt är klart. */
export const nextStep = timeline => timeline.find(s => !s.done) || null

// Från september planerar man nästa år (samma brytpunkt som höstbokslutet).
export const currentSeason = (date = new Date()) => date.getFullYear() + (date.getMonth() >= 8 ? 1 : 0)
