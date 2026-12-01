// Samlade pushpåminnelser i appen (fas 2). Enheten prenumererar via
// webbläsarens pushtjänst och adressen sparas i push_subscriptions. Valet
// veckovis/daglig sparas på kontot (user_metadata.reminders). Utskicket görs
// av serverfunktionen send-reminders. Se netlify/lib/reminders.js.

import { supabase } from './supabase'
import { callAi } from './api'   // samma inloggade anrop, ingen AI här

const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

/**
 * Vad enheten klarar:
 *   'ready'        påminnelser går att slå på
 *   'install'      iPhone/iPad: lägg först Groh! på hemskärmen
 *   'unsupported'  webbläsaren saknar push
 *   'denied'       användaren har nekat notiser i inställningarna
 *   'missing-key'  appen är inte inställd än (VAPID-nyckeln saknas)
 */
export function pushSupport() {
  if (isIos() && !isInstalled()) return 'install'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  if (!PUBLIC_KEY) return 'missing-key'
  if (Notification.permission === 'denied') return 'denied'
  return 'ready'
}

function keyBytes(base64url) {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

/** Användarens val ('weekly' | 'daily' | null) och om just den här enheten får notiser. */
export async function reminderState() {
  const { data } = await supabase.auth.getUser()
  const cadence = data?.user?.user_metadata?.reminders || null
  let thisDevice = false
  if (pushSupport() === 'ready' && Notification.permission === 'granted') {
    thisDevice = Boolean(await currentSubscription().catch(() => null))
  }
  return { cadence, thisDevice }
}

/** Slår på påminnelser på den här enheten. Svarar false om notiser nekades. */
export async function enableReminders(cadence = 'weekly') {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription())
    || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) })
  const { endpoint, keys } = sub.toJSON()
  const { error } = await supabase.from('push_subscriptions')
    .upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: 'user_id,endpoint' })
  if (error) throw error
  await setCadence(cadence)
  return true
}

export async function setCadence(cadence) {
  const { error } = await supabase.auth.updateUser({ data: { reminders: cadence } })
  if (error) throw error
}

/** Stänger av på den här enheten. Inga fler enheter kvar: stäng av helt. */
export async function disableReminders() {
  const sub = await currentSubscription().catch(() => null)
  if (sub) {
    await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
    await sub.unsubscribe().catch(() => {})
  }
  const { count } = await supabase.from('push_subscriptions').select('id', { count: 'exact', head: true })
  if (!count) await setCadence(null)
}

/** Skickar en påminnelse till mina enheter nu. */
export async function sendTestReminder() {
  return callAi('/api/push-test', {})
}

/** Vid utloggning: sluta skicka till den här enheten, men behåll valet på kontot. */
export async function forgetThisDevice() {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return
  const sub = await currentSubscription()
  if (!sub) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}
