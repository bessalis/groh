// Ett smalt band överst när appen går mot utvecklingsdatabasen groh-dev
// (deploy previews och branch deploys), så att man ser att det inte är de
// riktiga fröerna. Den riktiga appen visar inget.
const DEV_PROJECT = 'tyssbgleooqsaeddghsx'

const isTestEnvironment = () => String(import.meta.env.VITE_SUPABASE_URL || '').includes(DEV_PROJECT)

export default function TestBanner() {
  if (!isTestEnvironment()) return null
  return (
    <div className="test-banner" role="note">
      Testmiljö, inte dina riktiga fröer
    </div>
  )
}
