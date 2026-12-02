// Synpunkter från appen (Profil → Tyck till om Groh!). Sparas i tabellen
// feedback; användaren kan skicka men inte läsa. Linnéa läser i Table Editor.
import { supabase } from './supabase'

export async function sendFeedback(message, page = null) {
  const text = message.trim()
  if (!text) throw new Error('empty')
  const { error } = await supabase.from('feedback').insert({ message: text.slice(0, 4000), page })
  if (error) throw error
}
