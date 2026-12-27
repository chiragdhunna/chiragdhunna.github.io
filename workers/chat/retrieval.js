/** Keyword (BM25) search over projects. Needs no AI quota and no database. */

const STOPWORDS = new Set(
  "a about all an and any are as at be been built by can chirag did do does for from give had has have he her him his how i in is it its list made make me more of on or project projects s she show tell than that the their them they this to us use used uses using was were what when where which who why with work worked you your".split(
    " ",
  ),
);

export function tokenize(text) {
  return (String(text).toLowerCase().match(/[a-z0-9][a-z0-9+#]*/g) ?? [])
    .filter((word) => !STOPWORDS.has(word))
    .map((word) => (/[^s]s$/.test(word) && word.length > 3 ? word.slice(0, -1) : word));
}

export function buildIndex(projects) {
  const docs = projects.map((project) => {
    const name = tokenize(project.name);
    // "MidrunSwap" should also match "midrun swap".
    const nameParts = tokenize(project.name.replace(/([a-z])([A-Z])/g, "$1 $2"));
    const categories = tokenize(project.categories.join(" "));
    const counts = new Map();
    const words = [
      ...name, ...name, ...name,
      ...nameParts,
      ...categories, ...categories,
      ...tokenize(project.description),
    ];
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
    return { project, counts, length: words.length };
  });

  const docFrequency = new Map();
  for (const { counts } of docs) {
    for (const word of counts.keys()) {
      docFrequency.set(word, (docFrequency.get(word) ?? 0) + 1);
    }
  }
  const averageLength =
    docs.reduce((sum, doc) => sum + doc.length, 0) / (docs.length || 1);
  return { docs, docFrequency, averageLength };
}

/**
 * Best matches for the question. Earlier questions count for less, so
 * "what was it built with?" still finds the project just discussed.
 */
export function search(index, question, earlierQuestions = [], limit = 6) {
  const weights = new Map();
  for (const word of earlierQuestions.flatMap(tokenize)) weights.set(word, 0.3);
  for (const word of tokenize(question)) weights.set(word, 1);

  const k1 = 1.2;
  const b = 0.75;
  return index.docs
    .map(({ project, counts, length }) => {
      let score = 0;
      for (const [word, weight] of weights) {
        const count = counts.get(word);
        if (!count) continue;
        const df = index.docFrequency.get(word);
        const idf = Math.log(1 + (index.docs.length - df + 0.5) / (df + 0.5));
        const norm = k1 * (1 - b + (b * length) / index.averageLength);
        score += weight * idf * ((count * (k1 + 1)) / (count + norm));
      }
      return { project, score };
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map(({ project }) => project);
}
