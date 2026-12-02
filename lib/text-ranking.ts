const stopWords = new Set('a an and are as at be by can for from has have in is it of on or our that the their this to using we will with you your role looking required requirements candidate experience skills strong preferred'.split(' '));

export function rankingTerms(text: string) {
  return (text.normalize('NFKC').toLowerCase().match(/\.?[\p{L}\p{N}]+(?:[./-][\p{L}\p{N}]+)*(?:\+\+|#)?/gu) ?? [])
    .filter((term) => (term.length >= 2 || term === 'r' || term === 'c') && !stopWords.has(term) && !/^\d+$/.test(term));
}

function counts(terms: string[]) {
  const count = new Map<string, number>();
  for (const term of terms) count.set(term, (count.get(term) ?? 0) + 1);
  return count;
}

function buildIndex(documents: readonly string[]) {
  const frequency = new Map<string, number>();
  const entries = documents.map((document) => {
    const terms = rankingTerms(document);
    const termCounts = counts(terms);
    for (const term of termCounts.keys()) frequency.set(term, (frequency.get(term) ?? 0) + 1);
    return { termCounts, length: terms.length };
  });
  return { frequency, entries };
}

/** Cosine similarity against a shared corpus vocabulary, with sublinear term frequency. */
export function scoreTfIdf(query: string, documents: readonly string[]) {
  const { frequency, entries } = buildIndex(documents);
  const queryCounts = counts(rankingTerms(query));
  const weight = (term: string, count: number) =>
    (1 + Math.log(count)) * (1 + Math.log((1 + entries.length) / (1 + (frequency.get(term) ?? 0))));
  const queryWeights = new Map([...queryCounts].map(([term, count]) => [term, weight(term, count)]));
  const queryNorm = Math.sqrt([...queryWeights.values()].reduce((sum, value) => sum + value * value, 0));

  return entries.map(({ termCounts }) => {
    let dot = 0;
    let normSquared = 0;
    for (const [term, count] of termCounts) {
      const value = weight(term, count);
      normSquared += value * value;
      dot += value * (queryWeights.get(term) ?? 0);
    }
    return normSquared && queryNorm ? dot / (Math.sqrt(normSquared) * queryNorm) : 0;
  });
}

/** Okapi BM25 using the applicant's entries as the corpus. */
export function rankBm25(query: string, documents: readonly string[]) {
  const { frequency, entries } = buildIndex(documents);
  const averageLength = entries.reduce((sum, { length }) => sum + length, 0) / Math.max(1, entries.length);
  if (!averageLength) return [];

  const queryTerms = [...new Set(rankingTerms(query))].filter((term) => frequency.has(term));
  const k1 = 1.2;
  const b = 0.75;
  return entries.flatMap(({ termCounts, length }, index) => {
    const signals = queryTerms.flatMap((term) => {
      const count = termCounts.get(term);
      if (count === undefined) return [];
      const df = frequency.get(term) ?? 0;
      const idf = Math.log1p((entries.length - df + 0.5) / (df + 0.5));
      const weight = idf * (count * (k1 + 1)) / (count + k1 * (1 - b + b * length / averageLength));
      return [{ term, weight }];
    }).sort((first, second) => second.weight - first.weight);
    const score = signals.reduce((sum, { weight }) => sum + weight, 0);
    return score ? [{ index, score, terms: signals.map(({ term }) => term) }] : [];
  }).sort((first, second) => second.score - first.score || first.index - second.index);
}
