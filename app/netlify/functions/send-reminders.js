// Schemalagt utskick av samlade påminnelser, varje morgon kl. 06 UTC
// (07 svensk vintertid, 08 sommartid). Veckovis går ut på måndagar,
// daglig bara de dagar något är dags. Se netlify/lib/reminders.js.

import { dbAvailable, rest, getAuthUser } from '../lib/db.js'
import { vapidReady, stockholmNow, cadenceOf, digestForUser, sendToUser } from '../lib/reminders.js'

export default async () => {
  if (!dbAvailable() || !vapidReady()) {
    console.error('Påminnelser: databasnyckel eller VAPID-nycklar saknas i Netlify')
    return
  }
  const { today, monday } = stockholmNow()
  const subs = await rest('push_subscriptions?select=user_id') || []
  const userIds = [...new Set(subs.map(s => s.user_id))]
  let users = 0, notices = 0

  for (const id of userIds) {
    try {
      const user = await getAuthUser(id)
      const cadence = cadenceOf(user)
      if (!cadence || (cadence === 'weekly' && !monday)) continue
      const digest = await digestForUser(user, { today, cadence })
      if (!digest) continue
      const { sent } = await sendToUser(id, digest)
      users++; notices += sent
    } catch (err) {
      console.error('Påminnelse för en användare misslyckades', err?.message)
    }
  }
  console.log(`Påminnelser ${today}: ${notices} notiser till ${users} användare`)
}

export const config = { schedule: '0 6 * * *' }
