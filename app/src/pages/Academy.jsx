// Lilla akademin (fas 3): dina egna fröer som första lektioner, grupperade efter
// växtfamilj. Familjen kommer ur Wikidata (ingen AI). Lektionstexten är ett
// AI-utkast som skrivs först när du öppnar lektionen, och märks så.

import { useEffect, useState } from 'react'
import { Button, SectionLabel, AiNote } from '../components/ui'
import SeedImage from '../components/SeedImage'
import { loadImageIndex, imageFor } from '../lib/seedImages'
import { loadAcademy, loadLesson, NO_FAMILY } from '../lib/academy'

const PAGE = { maxWidth: '390px', margin: '0 auto', padding: '24px 16px calc(100px + env(safe-area-inset-bottom))', display: 'grid', gap: '16px' }

const titleOf = s => s.swedish_name || s.seeds[0]?.name || s.species

export default function Academy({ onOpenSeed }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [images, setImages] = useState(null)
  const [open, setOpen] = useState(null)   // { species, family }

  useEffect(() => {
    let live = true
    loadAcademy().then(d => { if (live) setData(d) }).catch(() => { if (live) setError('Akademin gick inte att hämta. Försök igen om en stund.') })
    loadImageIndex().then(idx => { if (live) setImages(idx) })
    return () => { live = false }
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [open])

  if (open) {
    return <Lesson key={open.species.key} species={open.species} family={open.family} images={images} onBack={() => setOpen(null)} onOpenSeed={onOpenSeed}
      onOpenRelative={s => setOpen({ species: s, family: open.family })} />
  }

  const count = data ? data.families.reduce((n, f) => n + f.species.length, 0) : 0

  return (
    <div style={PAGE}>
      <div>
        <h1 className="t-display-m" style={{ margin: '0 0 8px' }}>Lilla akademin</h1>
        <p className="t-prose" style={{ margin: 0 }}>
          Lär känna dina egna fröer: var de kommer ifrån, vilka de är släkt med och vilken jord de trivs i.
        </p>
      </div>

      {error && <p className="t-small" role="alert" style={{ margin: 0, color: 'var(--danger-text)' }}>{error}</p>}
      {!data && !error && <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>Hämtar dina fröer …</p>}

      {data && count === 0 && data.unknown.length === 0 && (
        <div className="card card--soft">
          <p className="t-body" style={{ margin: 0 }}>Lägg in några fröer, så blir de dina första lektioner.</p>
        </div>
      )}

      {data?.families.map(family => (
        <section key={family.id} className="card" aria-labelledby={`fam-${family.id}`} style={{ display: 'grid', gap: '12px' }}>
          <div>
            <h2 id={`fam-${family.id}`} className="t-heading" style={{ margin: 0 }}>{family.name}</h2>
            {family.latin && family.latin.toLowerCase() !== family.name.toLowerCase() && (
              <p className="t-caption" style={{ margin: '2px 0 0', color: 'var(--text-muted)' }}>{family.latin}</p>
            )}
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '8px' }}>
            {family.species.map(s => (
              <li key={s.key}>
                <button type="button" className="card card--compact card--muted" onClick={() => setOpen({ species: s, family })}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left' }}>
                  <SeedImage image={images && imageFor(s.seeds[0], images)} name={titleOf(s)} style={{ width: '48px', height: '48px', borderRadius: '10px', flexShrink: 0 }} />
                  <span style={{ display: 'grid', gap: '2px', minWidth: 0 }}>
                    <span className="t-body" style={{ fontWeight: 600 }}>{titleOf(s)}</span>
                    <span className="t-latin t-small" style={{ color: 'var(--text-muted)' }}>{s.species}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {data?.families.length > 0 && (
        <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>
          Familjerna kommer från Wikidata. Arter där familjen saknas kollas igen nästa gång.
        </p>
      )}

      {data?.unknown.length > 0 && (
        <section className="card card--muted" aria-labelledby="fam-unknown" style={{ display: 'grid', gap: '8px' }}>
          <SectionLabel id="fam-unknown" style={{ margin: 0 }}>Inte uppslagna än</SectionLabel>
          <p className="t-small" style={{ margin: 0 }}>
            Öppna fröet en gång, så slår Groh! upp arten och den hamnar i rätt familj.
          </p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {data.unknown.map(seed => (
              <li key={seed.id}><Button variant="secondary" onClick={() => onOpenSeed(seed)}>{seed.name}</Button></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Lesson({ species, family, images, onBack, onOpenSeed, onOpenRelative }) {
  const [lesson, setLesson] = useState(null)
  const [error, setError] = useState('')
  const relatives = family.id === NO_FAMILY ? [] : family.species.filter(s => s.key !== species.key)

  useEffect(() => {
    let live = true
    loadLesson(species.key)
      .then(l => { if (live) setLesson(l) })
      .catch(e => { if (live) setError(e.status === 429 ? e.message : 'Lektionen gick inte att hämta just nu. Försök igen om en stund.') })
    return () => { live = false }
  }, [species.key])

  const title = titleOf(species)

  return (
    <div style={PAGE}>
      <div>
        <Button variant="link" onClick={onBack}>← Akademin</Button>
        <SeedImage image={images && imageFor(species.seeds[0], images)} name={title} size="large"
          style={{ width: '100%', aspectRatio: '3 / 4', maxHeight: '320px', margin: '8px 0 12px', borderRadius: '16px' }} />
        <h1 className="t-display-m" style={{ margin: 0 }}>{title}</h1>
        <p className="t-latin" style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>{species.species}</p>
        {family.id !== NO_FAMILY && (
          <p className="t-small" style={{ margin: '6px 0 0' }}>
            Familj: {family.name}{family.latin && family.latin.toLowerCase() !== family.name.toLowerCase() ? ` (${family.latin})` : ''}
          </p>
        )}
      </div>

      {!lesson && !error && <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>Hämtar lektionen …</p>}
      {error && <p className="t-small" role="alert" style={{ margin: 0, color: 'var(--danger-text)' }}>{error}</p>}

      {lesson && (
        <section className="card" style={{ display: 'grid', gap: '14px' }} aria-label="Lektion">
          {lesson.origin && (
            <div>
              <SectionLabel as="h3" style={{ margin: '0 0 4px' }}>Ursprung</SectionLabel>
              <p className="t-prose" style={{ margin: 0 }}>{lesson.origin}</p>
            </div>
          )}
          {lesson.history && (
            <div>
              <SectionLabel as="h3" style={{ margin: '0 0 4px' }}>Historia</SectionLabel>
              <p className="t-prose" style={{ margin: 0 }}>{lesson.history}</p>
            </div>
          )}
          {lesson.soil && (
            <div>
              <SectionLabel as="h3" style={{ margin: '0 0 4px' }}>Jord och läge</SectionLabel>
              <p className="t-prose" style={{ margin: 0 }}>{lesson.soil}</p>
            </div>
          )}
          <AiNote status={lesson.status} />
        </section>
      )}

      {relatives.length > 0 && (
        <section className="card" aria-labelledby="relatives" style={{ display: 'grid', gap: '8px' }}>
          <SectionLabel id="relatives" style={{ margin: 0 }}>Släkt bland dina fröer</SectionLabel>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {relatives.map(s => (
              <li key={s.key}><Button variant="secondary" onClick={() => onOpenRelative(s)}>{titleOf(s)}</Button></li>
            ))}
          </ul>
        </section>
      )}

      <section className="card card--muted" aria-labelledby="your-seeds" style={{ display: 'grid', gap: '8px' }}>
        <SectionLabel id="your-seeds" style={{ margin: 0 }}>Dina påsar</SectionLabel>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {species.seeds.map(seed => (
            <li key={seed.id}><Button variant="secondary" onClick={() => onOpenSeed(seed)}>{seed.cultivar ? `${seed.name}, ${seed.cultivar}` : seed.name}</Button></li>
          ))}
        </ul>
      </section>

      <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>
        Källor: namn och familj från{' '}
        {species.wikidata_id
          ? <a href={`https://www.wikidata.org/wiki/${species.wikidata_id}`} target="_blank" rel="noreferrer">Wikidata</a>
          : 'Wikidata'}
        . Lektionstexten är skriven av AI i egna ord, inte hämtad från någon källa.
      </p>
    </div>
  )
}
