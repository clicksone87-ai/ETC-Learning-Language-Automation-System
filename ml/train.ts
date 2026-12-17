import { readFileSync, writeFileSync } from "node:fs";
import { fit, evaluate } from "./model.ts";
const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const model = fit(data);
writeFileSync(
  process.argv[3],
  JSON.stringify({
    model,
    test: evaluate(
      model,
      data.filter((e: any) => e.split === "test"),
    ),
  }),
);
