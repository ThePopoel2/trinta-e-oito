const ENDPOINT = "https://query.wikidata.org/sparql";
const UA = "TrintaEOito/0.1 (open-data football pipeline; educational, contact: project)";

let lastCall = 0;
const MIN_GAP_MS = 550; // be polite to WDQS (~2 req/s)

async function gate() {
  const wait = lastCall + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
}

export async function sparql(query, attempt = 0) {
  await gate();
  const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/sparql-results+json" },
    });
    if (res.status === 429 || res.status >= 500) throw new Error(`retryable ${res.status}`);
    if (!res.ok) throw new Error(`SPARQL ${res.status}: ${(await res.text()).slice(0, 160)}`);
    let json;
    try {
      json = await res.json();
    } catch {
      throw new Error("retryable: malformed JSON body");
    }
    return json.results.bindings;
  } catch (e) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
      return sparql(query, attempt + 1);
    }
    throw e;
  }
}

export const qid = (uri) => uri.split("/").pop();
