// Växtkännedom: dina fröer grupperade efter familj (familjen från Wikidata).

import { Button, SectionLabel } from '../ui'
import SeedImage from '../SeedImage'
import { imageFor } from '../../lib/seedImages'
import { titleOf } from '../../lib/academy'

export default function Families({ data, images, onBack, onOpenSpecies, onOpenSeed, onDrill }) {
  const known = data.families.filter(f => f.latin)
  return (
    <div className="academy-page">
      <div>
        <Button variant="link" onClick={onBack}>← Akademin</Button>
        <h1 className="t-display-m" style={{ margin: '8px 0 6px' }}>Namn och familjer</h1>
        <p className="t-prose" style={{ margin: 0 }}>
          Släktskap säger mycket: växter i samma familj har ofta liknande blommor, frön och behov, och samma skadedjur.
        </p>
      </div>

      {known.length > 0 && <Button variant="primary" onClick={onDrill}>Öva familjerna</Button>}

      {data.families.map(family => (
        <section key={family.id} className="card" aria-labelledby={`fam-${family.id}`} style={{ display: 'grid', gap: '12px' }}>
          <div>
            <h2 id={`fam-${family.id}`} className="t-heading" style={{ margin: 0 }}>{family.name}</h2>
            {family.latin && family.latin.toLowerCase() !== family.name.toLowerCase() && (
              <p className="t-caption" style={{ margin: '2px 0 0', color: 'var(--text-muted)' }}>{family.latin}</p>
            )}
          </div>
          <ul className="academy-list">
            {family.species.map(s => (
              <li key={s.key}>
                <button type="button" className="card card--compact card--muted academy-row" onClick={() => onOpenSpecies(s, family)}>
                  <SeedImage image={images && imageFor(s.seeds[0], images)} name={titleOf(s)} style={{ width: '48px', height: '48px', borderRadius: '10px', flexShrink: 0 }} />
                  <span style={{ display: 'grid', gap: '2px', minWidth: 0 }}>
                    <span className="t-body" style={{ fontWeight: 700 }}>{titleOf(s)}</span>
                    <span className="t-latin t-small" style={{ color: 'var(--text-muted)' }}>{s.species}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {data.families.length > 0 && (
        <p className="t-caption" style={{ margin: 0, color: 'var(--text-muted)' }}>
          Familjerna kommer från Wikidata. Arter där familjen saknas kollas igen nästa gång.
        </p>
      )}

      {data.unknown.length > 0 && (
        <section className="card card--muted" aria-labelledby="fam-unknown" style={{ display: 'grid', gap: '8px' }}>
          <SectionLabel id="fam-unknown" style={{ margin: 0 }}>Inte uppslagna än</SectionLabel>
          <p className="t-small" style={{ margin: 0 }}>Öppna fröet en gång, så slår Groh! upp arten och den hamnar i rätt familj.</p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {data.unknown.map(seed => <li key={seed.id}><Button variant="secondary" onClick={() => onOpenSeed(seed)}>{seed.name}</Button></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
