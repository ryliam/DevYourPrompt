import { readFileSync } from "node:fs";
import { feedback, type Submission } from "../shared/schema.ts";
import { z } from "zod";
const resource = (file: string) =>
  readFileSync(`knowledge/${file}`, "utf8").trim();
const system = [
  "identity",
  "principles",
  "evaluation",
  "pedagogy",
  "guardrails",
]
  .map((name) => resource(`${name}.md`))
  .join("\n\n");
const examples = z
  .array(z.object({ prompt: z.string(), result: feedback }))
  .parse(JSON.parse(resource("examples.json")));
export function messages(input: Submission) {
  return [
    { role: "system", content: system },
    ...examples.flatMap((example) => [
      { role: "user", content: JSON.stringify({ prompt: example.prompt }) },
      { role: "assistant", content: JSON.stringify(example.result) },
    ]),
    { role: "user", content: JSON.stringify(input) },
  ];
}
