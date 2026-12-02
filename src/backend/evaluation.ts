import { z } from "zod";
import { config, Failure } from "./config.ts";
import { messages } from "./context.ts";
import { checkInput, validateOutput } from "./guardrails.ts";
import { health, request } from "./llm.ts";
import { submission, feedback } from "../shared/schema.ts";
const schema = z.toJSONSchema(feedback);
export async function evaluate(body: unknown, signal: AbortSignal) {
  const parsed = submission.safeParse(body);
  if (!parsed.success)
    throw new Failure(
      400,
      "Vérifiez les champs. Le prompt doit contenir entre 1 et 12 000 caractères.",
    );
  checkInput(Object.values(parsed.data).join("\n"));
  const { model, context } = await health(signal);
  const chat = {
    messages: messages(parsed.data),
    chat_template_kwargs: { enable_thinking: false },
  };
  const rendered = z
    .object({ prompt: z.string() })
    .parse(await request("/apply-template", signal, chat));
  const { tokens } = z
    .object({ tokens: z.array(z.number()) })
    .parse(
      await request("/tokenize", signal, {
        content: rendered.prompt,
        add_special: true,
        parse_special: true,
      }),
    );
  if (tokens.length + config.output + 16 > Math.min(context, config.context))
    throw new Failure(
      413,
      "Le prompt dépasse la fenêtre de contexte. Raccourcissez-le puis réessayez.",
    );
  const result = await request("/v1/chat/completions", signal, {
    ...chat,
    model,
    stream: false,
    max_tokens: config.output,
    temperature: config.temperature,
    response_format: {
      type: "json_schema",
      json_schema: { name: "feedback", strict: true, schema },
    },
  });
  const choice = z
    .object({
      choices: z
        .array(
          z.object({
            finish_reason: z.literal("stop"),
            message: z.object({ content: z.string() }),
          }),
        )
        .min(1),
    })
    .safeParse(result);
  if (!choice.success)
    throw new Failure(
      502,
      "Le modèle a produit une réponse incomplète. Relancez l’analyse.",
    );
  return validateOutput(choice.data.choices[0].message.content);
}
