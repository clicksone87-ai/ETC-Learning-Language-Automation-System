// SYNTHETIC regression results only. Both sets have informed rule revisions.
// Keep intent separate from score thresholds, source age and contact permission.
import { classify } from "../src/intent.ts";
import { holdout } from "../tests/intent-holdout.ts";
import { auditCases } from "../tests/intent-audit.ts";

for (const [name, cases] of [["initial", holdout], ["audit", auditCases]] as const) {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  const misses: Record<string, number> = {};
  for (const {lang,text,demand} of cases) {
    const prediction = classify({ text, synthetic: true });
    if (prediction.demand && demand) tp++;
    else if (prediction.demand) fp++;
    else if (demand) {
      fn++;
      misses[lang] = (misses[lang] ?? 0) + 1;
    } else tn++;
  }
  console.log(JSON.stringify({
    name, synthetic: true, languages: new Set(cases.map(x => x.lang)).size,
    cases: cases.length, tp, tn, fp, fn, missedByLanguage: misses,
  }));
}
