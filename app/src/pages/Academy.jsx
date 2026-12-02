// Lilla akademin (fas 3). Fyra delar, efter grunderna i trädgårdsmästar-
// utbildningarna men i en hemmaodlares takt:
//   1. Lärstigen: sex kapitel om fröet, jorden, sådden, plantan, livet ute och
//      fröskörden (växtbiologi, marklära, odling). Lika för alla, följer säsongen.
//   2. Namn och familjer: växtkännedomen, byggd på dina egna fröer, med upprepning.
//   3. Lär känna dina fröer: fördjupningar efter vad dina arter behöver.
//   4. Lär med händerna: övningar i din egen odling.

import { useEffect, useState } from 'react'
import { Button, SectionLabel } from '../components/ui'
import { loadImageIndex } from '../lib/seedImages'
import { loadAcademy, loadProgress, markChapterRead, masteredCount, titleOf, NO_FAMILY } from '../lib/academy'
import { CHAPTERS, TOPICS, EXERCISES, chapterForMonth } from '../lib/academyContent'
import Chapter from '../components/academy/Chapter'
import Lesson from '../components/academy/Lesson'
import Families from '../components/academy/Families'
import Drill from '../components/academy/Drill'
import Exercise from '../components/academy/Exercise'
import '../styles/academy.css'

function topicFor(s) {
  if (s.requires_pretreatment) return { key: 'pretreatment', ...TOPICS.pretreatment }
  if (s.frost_sensitive) return { key: 'frost', ...TOPICS.frost }
  return { key: 'know', ...TOPICS.know }
}
const TOPIC_ORDER = { pretreatment: 0, frost: 1, know: 2 }

export default function Academy({ onOpenSeed, onNavigate }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [images, setImages] = useState(null)
  const [progress, setProgress] = useState({ read: [], cards: {} })
  const [view, setView] = useState({ kind: 'home' })

  useEffect(() => {
    let live = true
    loadAcademy().then(d => { if (live) setData(d) }).catch(() => { if (live) setError('Dina fröer gick inte att hämta. Försök igen om en stund.') })
    loadImageIndex().then(idx => { if (live) setImages(idx) })
    loadProgress().then(p => { if (live) setProgress(p) }).catch(() => {})
    return () => { live = false }
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [view])

  const home = () => setView({ kind: 'home' })
  const openChapter = id => setView({ kind: 'chapter', id })

  if (view.kind === 'chapter') {
    const chapter = CHAPTERS.find(c => c.id === view.id)
    const next = CHAPTERS.find(c => c.id === view.id + 1)
    return <Chapter key={chapter.id} chapter={chapter} read={progress.read.includes(chapter.id)} onBack={home} onNavigate={onNavigate}
      onRead={() => markChapterRead(progress, chapter.id).then(setProgress).catch(() => {})}
      onNext={next ? () => openChapter(next.id) : null} />
  }
  if (view.kind === 'lesson') {
    return <Lesson key={view.species.key} species={view.species} family={view.family} topic={view.topic} images={images}
      onBack={view.from === 'families' ? () => setView({ kind: 'families' }) : home} onOpenSeed={onOpenSeed} onOpenChapter={openChapter}
      onOpenRelative={s => setView({ ...view, species: s, topic: topicFor(s) })} />
  }
  if (view.kind === 'families' && data) {
    return <Families data={data} images={images} onBack={home} onOpenSeed={onOpenSeed} onDrill={() => setView({ kind: 'drill' })}
      onOpenSpecies={(s, family) => setView({ kind: 'lesson', species: s, family, topic: topicFor(s), from: 'families' })} />
  }
  if (view.kind === 'drill' && data) {
    return <Drill families={data.families} progress={progress} onBack={home} onSaved={setProgress} />
  }
  if (view.kind === 'exercise') {
    return <Exercise exercise={EXERCISES.find(e => e.id === view.id)} onBack={home} onNavigate={onNavigate} />
  }

  // ── Startvyn ────────────────────────────────────────────────────────────
  const nowId = chapterForMonth(new Date().getMonth() + 1)
  const nextUnread = CHAPTERS.find(c => !progress.read.includes(c.id))
  const started = progress.read.length > 0

  const species = data ? data.families.flatMap(f => f.species.map(s => ({ ...s, family: f }))) : []
  const known = data ? data.families.filter(f => f.id !== NO_FAMILY) : []
  const knownSpecies = known.reduce((n, f) => n + f.species.length, 0)
  const mastered = data ? masteredCount(data.families, progress) : 0
  const topics = species.map(s => ({ s, topic: topicFor(s) }))
    .sort((a, b) => TOPIC_ORDER[a.topic.key] - TOPIC_ORDER[b.topic.key] || titleOf(a.s).localeCompare(titleOf(b.s), 'sv'))
    .slice(0, 4)

  return (
    <div className="academy-page">
      <div>
        <h1 className="t-display-m" style={{ margin: '0 0 6px' }}>Lilla akademin</h1>
        <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>Här lär du dig om dina fröer.</p>
      </div>

      <section className="card card--feature card--roomy academy-hero" aria-labelledby="hero">
        <p className="t-label" style={{ margin: 0, color: 'var(--on-feature)' }}>{CHAPTERS.length} kapitel · i din egen takt</p>
        <h2 id="hero" className="t-display-m" style={{ margin: 0, color: 'var(--on-feature)' }}>Väx med din odling.</h2>
        <p className="t-small" style={{ margin: 0, color: 'var(--on-feature)' }}>
          Som en liten trädgårdsmästarutbildning: förstå fröet, lär känna jorden och följ plantan hela vägen.
        </p>
        <Button variant="feature" full onClick={() => openChapter((nextUnread || CHAPTERS.find(c => c.id === nowId)).id)}>
          {!started ? 'Börja din lärstig →' : nextUnread ? `Fortsätt med kapitel ${nextUnread.id} →` : 'Repetera kapitlet som passar nu →'}
        </Button>
        <p className="t-caption" style={{ margin: 0, color: 'var(--on-feature)' }}>Läs · prova i din odling · testa dina kunskaper</p>
      </section>

      <section aria-labelledby="path" className="academy-section">
        <div>
          <h2 id="path" className="t-heading-l" style={{ margin: 0 }}>Din lärstig</h2>
          <p className="t-small" style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>Från grunderna till en hel odlingssäsong.</p>
        </div>
        <ol className="path">
          {CHAPTERS.map(c => {
            const read = progress.read.includes(c.id)
            return (
              <li key={c.id}>
                <button type="button" className={`path__item ${c.id === nowId ? 'path__item--now' : ''}`} onClick={() => openChapter(c.id)}>
                  <span className={`path__no ${read ? 'path__no--read' : ''}`} aria-hidden="true">{read ? '✓' : String(c.id).padStart(2, '0')}</span>
                  <span className="path__text">
                    <span className="t-heading-s">{c.title}</span>
                    <span className="t-small" style={{ color: 'var(--text-muted)' }}>{c.sub}</span>
                    {(c.id === nowId || read) && (
                      <span className="t-caption path__tags">
                        {c.id === nowId && <span className="path__tag">Passar nu</span>}
                        {read && <span>Läst</span>}
                      </span>
                    )}
                  </span>
                  <span className="path__chevron" aria-hidden="true">›</span>
                </button>
              </li>
            )
          })}
        </ol>
      </section>

      <section aria-labelledby="names" className="academy-section">
        <div>
          <h2 id="names" className="t-heading-l" style={{ margin: 0 }}>Namn och familjer</h2>
          <p className="t-small" style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>
            Växtkännedom är det största blocket i en trädgårdsmästarutbildning. Börja med dina egna fröer.
          </p>
        </div>
        {error && <p className="t-small" role="alert" style={{ margin: 0, color: 'var(--danger-text)' }}>{error}</p>}
        {!data && !error && <p className="t-small" style={{ margin: 0, color: 'var(--text-muted)' }}>Hämtar dina fröer …</p>}
        {data && (
          <div className="card" style={{ display: 'grid', gap: '12px' }}>
            {knownSpecies > 0 ? (
              <>
                <p className="t-body" style={{ margin: 0 }}>
                  <strong>{knownSpecies} {knownSpecies === 1 ? 'art' : 'arter'}</strong> i <strong>{known.length} {known.length === 1 ? 'familj' : 'familjer'}</strong> bland dina fröer.
                  {mastered > 0 && ` ${mastered} sitter redan.`}
                </p>
                <ul className="family-chips">
                  {known.map(f => <li key={f.id} className="t-caption">{f.name}</li>)}
                </ul>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <Button variant="secondary" onClick={() => setView({ kind: 'drill' })}>Öva familjerna</Button>
                  <Button variant="link" onClick={() => setView({ kind: 'families' })}>Se alla familjer →</Button>
                </div>
              </>
            ) : (
              <>
                <p className="t-small" style={{ margin: 0 }}>
                  {species.length || data.unknown.length ? 'Familjerna för dina fröer hämtas. Titta in igen om en stund.' : 'Lägg in några fröer, så blir de det första du lär dig.'}
                </p>
                {data.unknown.length > 0 && <Button variant="link" onClick={() => setView({ kind: 'families' })}>Se dina fröer →</Button>}
              </>
            )}
          </div>
        )}
      </section>

      {topics.length > 0 && (
        <section aria-labelledby="yours" className="academy-section">
          <div>
            <h2 id="yours" className="t-heading-l" style={{ margin: 0 }}>Lär känna dina fröer</h2>
            <p className="t-small" style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>Små fördjupningar för det du odlar.</p>
          </div>
          <ul className="topic-grid">
            {topics.map(({ s, topic }, i) => (
              <li key={s.key}>
                <button type="button" className={`topic-card ${i % 2 ? 'topic-card--moss' : 'topic-card--warm'}`}
                  onClick={() => setView({ kind: 'lesson', species: s, family: s.family, topic })}>
                  <span className="t-small" style={{ fontWeight: 700 }}>{titleOf(s)}</span>
                  <span className="t-heading">{topic.key === 'know' ? `Lär känna ${titleOf(s).toLowerCase()}` : topic.title}</span>
                  <span className="t-caption" style={{ color: 'var(--text-muted)' }}>{topic.sub}</span>
                  <span className="t-small topic-card__link">Läs →</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="hands" className="academy-section">
        <h2 id="hands" className="t-heading-l" style={{ margin: 0 }}>Lär med händerna</h2>
        {EXERCISES.map(e => (
          <button key={e.id} type="button" className="exercise-card" onClick={() => setView({ kind: 'exercise', id: e.id })}>
            <SectionLabel as="span" style={{ margin: 0, color: 'var(--text-accent)' }}>Från teori till praktik</SectionLabel>
            <span className="t-heading">{e.title}</span>
            <span className="t-small" style={{ color: 'var(--text-muted)' }}>{e.sub}</span>
            <span className="t-small topic-card__link">Se övningen →</span>
          </button>
        ))}
      </section>
    </div>
  )
}
