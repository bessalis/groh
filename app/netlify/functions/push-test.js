// Skickar en påminnelse till den inloggades enheter direkt, för att testa.
// Visar veckans innehåll oavsett dag; finns inget aktuellt kommer en kort
// bekräftelse i stället, så att man ser att notiserna fungerar.

import { requireUser, json } from '../lib/auth.js'
import { dbAvailable } from '../lib/db.js'
import { vapidReady, stockholmNow, digestForUser, sendToUser } from '../lib/reminders.js'

export default async (req) => {
  const { error, user } = await requireUser(req)
  if (error) return error
  if (!dbAvailable() || !vapidReady()) return json({ error: 'Påminnelserna är inte inställda i Netlify än' }, 500)

  try {
    const { today } = stockholmNow()
    const digest = await digestForUser(user, { today, cadence: 'weekly' })
      || { title: 'Påminnelserna är på', body: 'Just nu finns inget att göra. Groh! hör av sig när det är dags att så, skola om eller plantera ut.' }
    const result = await sendToUser(user.id, digest)
    return json(result, 200)
  } catch (err) {
    console.error('push-test', err?.message)
    return json({ error: 'Kunde inte skicka' }, 500)
  }
}

export const config = { path: '/api/push-test' }
