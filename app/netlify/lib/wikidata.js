// Familj för en art ur Wikidata (CC0, fritt även kommersiellt). Ingen AI.
// Slår upp arten på sitt vetenskapliga namn (P225), går uppåt i släktträdet
// (P171) till rangen familj (P105 = Q35409) och tar familjens vetenskapliga
// och svenska namn. Hittas inte arten provas släktet (första ordet).

const ENDPOINT = 'https://query.wikidata.org/sparql'
const FAMILY = 'Q35409'

const escape = s => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')

function query(taxon) {
  return `SELECT ?item ?familyName ?familySv WHERE {
  ?item wdt:P225 "${escape(taxon)}" .
  ?item wdt:P171* ?family .
  ?family wdt:P105 wd:${FAMILY} ;
          wdt:P225 ?familyName .
  OPTIONAL { ?family rdfs:label ?familySv FILTER(LANG(?familySv) = "sv") }
} LIMIT 1`
}

async function ask(taxon) {
  const res = await fetch(`${ENDPOINT}?format=json&query=${encodeURIComponent(query(taxon))}`, {
    headers: {
      Accept: 'application/sparql-results+json',
      // Wikidata vill att anropare säger vilka de är.
      'User-Agent': 'Groh/1.0 (https://grooh.netlify.app; groh@bessalis.net)',
    },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`Wikidata ${res.status}`)
  const row = (await res.json())?.results?.bindings?.[0]
  if (!row) return null
  return {
    wikidata_id: row.item.value.split('/').pop(),
    family: row.familyName?.value || null,
    family_sv: row.familySv?.value?.toLowerCase() || null,
  }
}

/** { wikidata_id, family, family_sv } eller null om inget hittades. */
export async function familyFor(species) {
  const name = String(species || '').trim().replace(/\s+/g, ' ')
  if (!name) return null
  const found = await ask(name)
  if (found) return found
  const genus = name.split(' ')[0]
  if (genus && genus !== name) {
    const byGenus = await ask(genus)
    if (byGenus) return { ...byGenus, wikidata_id: null }
  }
  return null
}
