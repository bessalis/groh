// Lektionen om en art: namn, familj, släkt bland dina fröer, fördjupningen
// som passar arten och ett AI-utkast om ursprung, historia och jord.

import { useEffect, useState } from 'react'
import { Button, SectionLabel, AiNote } from '../ui'
import SeedImage from '../SeedImage'
import { imageFor } from '../../lib/seedImages'
import { loadLesson, NO_FAMILY, titleOf } from '../../lib/academy'

export default function Lesson({ species, family, topic, images, onBack, onOpenSeed, onOpenRelative, onOpenChapter }) {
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
    <div className="academy-page">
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

      {topic?.text && (
        <section className="card card--soft" aria-labelledby="topic" style={{ display: 'grid', gap: '8px', justifyItems: 'start' }}>
          <SectionLabel id="topic" style={{ margin: 0 }}>{topic.title}</SectionLabel>
          <p className="t-small" style={{ margin: 0 }}>{topic.text}</p>
          {topic.key === 'pretreatment' && species.pretreatment_note && (
            <AiNote status={species.status}>För {titleOf(species).toLowerCase()}: {species.pretreatment_note}</AiNote>
          )}
          {topic.chapter && <Button variant="link" onClick={() => onOpenChapter(topic.chapter)}>Läs kapitel {topic.chapter} →</Button>}
        </section>
      )}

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
