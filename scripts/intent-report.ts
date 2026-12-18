// SYNTHETIC. Only initial and audit cases informed rule revisions.
// Blind and independent sets were first scored at a9ef2df and d296911.
// Keep intent separate from score thresholds, source age and contact permission.
import { readFileSync } from "node:fs";
import { classify } from "../src/intent.ts";
import { holdout } from "../tests/intent-holdout.ts";
import { auditCases } from "../tests/intent-audit.ts";

function sample(file: string): { lang: string; text: string; demand: boolean }[] {
  return JSON.parse(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8"));
}

for (const [name, cases] of [
  ["initial", holdout], ["audit", auditCases],
  ["blind", sample("intent-blind-synthetic.json")],
  ["independent", sample("intent-independent-synthetic.json")],
] as const) {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  const falseAlarms: Record<string, number> = {};
  const misses: Record<string, number> = {};
  for (const {lang,text,demand} of cases) {
    const prediction = classify({ text, synthetic: true });
    if (prediction.demand && demand) tp++;
    else if (prediction.demand) {
      fp++;
      falseAlarms[lang] = (falseAlarms[lang] ?? 0) + 1;
    } else if (demand) {
      fn++;
      misses[lang] = (misses[lang] ?? 0) + 1;
    } else tn++;
  }
  console.log(JSON.stringify({
    name, synthetic: true, languages: new Set(cases.map(x => x.lang)).size,
    cases: cases.length, tp, tn, fp, fn, missedByLanguage: misses, falseAlarmsByLanguage: falseAlarms,
  }));
}
