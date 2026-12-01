// Samlade pushpåminnelser (fas 2): hämtar det som behövs ur databasen, bygger
// notisen med src/lib/reminderDigest.js och skickar den med web push.
// Ingen AI: stegen räknas fram ur tidslinjen och säsongstipset är redan sparat.
//
// Kräver i Netlify: VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY och VAPID_SUBJECT
// (mailto:-adress). Nycklarna skapas en gång med `npx web-push generate-vapid-keys`.

import { setVapidDetails, sendNotification } from 'web-push'
import { rest, quoteList, getSeasonTips } from './db.js'
import { buildDigest } from '../../src/lib/reminderDigest.js'
import { currentSeason } from '../../src/lib/plantTimeline.js'
import { SOWING_FIELDS } from '../../src/lib/packet.js'

const TZ = 'Europe/Stockholm'
const ZONES = [1, 2, 3, 4, 5, 6, 7, 8]
const VARIETY_COLUMNS = ['key', ...SOWING_FIELDS].join(',')
const SEED_COLUMNS = ['name', 'is_archived', 'variety_key', 'frost_sensitive', ...SOWING_FIELDS].join(',')

export function vapidReady() {
  const pub = process.env.VITE_VAPID_PUBLIC_KEY
  const priv = process.env.VAPID_PRIVATE_KEY
  if (!pub || !priv) return false
  setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:hej@grooh.netlify.app', pub, priv)
  return true
}

/** Dagens datum och veckodag i svensk tid. */
export function stockholmNow(date = new Date()) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(date)
  return { today, monday: weekday === 'Mon' }
}

/** Vad användaren valt: 'weekly', 'daily' eller null (avstängt). */
export function cadenceOf(user) {
  const value = user?.user_metadata?.reminders
  return value === 'daily' || value === 'weekly' ? value : null
}

function frostCtxOf(user) {
  const zone = Number(user?.user_metadata?.zone)
  return { zone: ZONES.includes(zone) ? zone : 2, override: user?.user_metadata?.last_frost || null }
}

async function loadPlants(userId, season) {
  const rows = await rest(`plants?user_id=eq.${userId}&season=eq.${season}&template=not.is.null`
    + `&select=id,season,template,plant_steps(step,planned_date,done_date),seeds(${SEED_COLUMNS})`) || []
  const plants = rows.filter(p => p.seeds && !p.seeds.is_archived)
  const keys = [...new Set(plants.map(p => p.seeds.variety_key).filter(Boolean))]
  const varieties = keys.length
    ? new Map((await rest(`plant_varieties?key=${quoteList(keys)}&select=${VARIETY_COLUMNS}`) || []).map(v => [v.key, v]))
    : new Map()
  return plants.map(p => ({ ...p, seed: p.seeds, variety: varieties.get(p.seeds.variety_key) || null }))
}

/** Notisen för en användare i dag, eller null om inget är aktuellt. */
export async function digestForUser(user, { today, cadence }) {
  const frostCtx = frostCtxOf(user)
  const season = currentSeason(new Date(`${today}T12:00:00Z`))
  const plants = await loadPlants(user.id, season)
  const tip = await getSeasonTips(frostCtx.zone, Number(today.slice(5, 7))).catch(() => null)
  return buildDigest({ plants, frostCtx, today, cadence, tip })
}

/** Skickar till alla användarens enheter. Enheter som inte finns längre tas bort. */
export async function sendToUser(userId, digest) {
  const subs = await rest(`push_subscriptions?user_id=eq.${userId}&select=id,endpoint,p256dh,auth`) || []
  const payload = JSON.stringify({ title: digest.title, body: digest.body, url: '/' })
  let sent = 0
  for (const s of subs) {
    try {
      await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 12 * 3600, urgency: 'low' })
      await rest(`push_subscriptions?id=eq.${s.id}`, { method: 'PATCH', body: { last_sent_at: new Date().toISOString() } })
      sent++
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        await rest(`push_subscriptions?id=eq.${s.id}`, { method: 'DELETE' })
      } else {
        console.error('Push misslyckades', err?.statusCode, err?.body || err?.message)
      }
    }
  }
  return { devices: subs.length, sent }
}
