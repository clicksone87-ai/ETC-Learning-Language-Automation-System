export type Example = {
  input: string;
  output: string;
  lang: string;
  service: string;
  channel: string;
  split: string;
};
type Vector = Record<string, number>;
export type Model = { vectors: Vector[]; counts: number[] };
function vector(x: Pick<Example, "input" | "lang" | "service" | "channel">) {
  const terms = [
    x.lang,
    x.service,
    x.channel,
    ...x.input.toLowerCase().split(/[^\p{L}]+/u),
  ];
  return Object.fromEntries(terms.filter(Boolean).map((t) => ["t:" + t, 1]));
}
export function predict(
  m: Model,
  x: Pick<Example, "input" | "lang" | "service" | "channel">,
) {
  const v = vector(x);
  const scores = m.vectors.map(
    (c) =>
      Object.keys(v).reduce((s, k) => s + (c[k] || 0), 0) /
      (Math.hypot(...Object.values(c)) || 1),
  );
  return Number(scores[1] > scores[0]);
}
export function fit(data: Example[]) {
  const m: Model = { vectors: [{}, {}], counts: [0, 0] };
  for (const row of data.filter((r) => r.split === "train")) {
    const label = Number(row.output === "warm"),
      v = m.vectors[label];
    m.counts[label]++;
    for (const k of Object.keys(vector(row))) v[k] = (v[k] || 0) + 1;
  }
  if (!m.counts.every(Boolean))
    throw Error("Both tones required in training split");
  return m;
}
export function evaluate(model: Model | undefined, data: Example[]) {
  const t = performance.now();
  const score = (a: Example[]) => {
    let tp = 0,
      fp = 0,
      fn = 0,
      correct = 0;
    for (const r of a) {
      const y = r.output === "warm",
        p = model ? !!predict(model, r) : false;
      if (y === p) correct++;
      if (p && y) tp++;
      else if (p) fp++;
      else if (y) fn++;
    }
    return {
      n: a.length,
      accuracy: correct / (a.length || 1),
      precision: tp / (tp + fp || 1),
      recall: tp / (tp + fn || 1),
      f1: (2 * tp) / (2 * tp + fp + fn || 1),
    };
  };
  return {
    ...score(data),
    languages: Object.fromEntries(
      [...new Set(data.map((r) => r.lang))].map((l) => [
        l,
        score(data.filter((r) => r.lang === l)),
      ]),
    ),
    ms: performance.now() - t,
    bytes: Buffer.byteLength(JSON.stringify(model ?? {})),
  };
}
