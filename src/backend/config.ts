import { z } from "zod";
export function loopback(value: string) {
  const url = new URL(value);
  if (
    url.protocol !== "http:" ||
    !["127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw Error(
      "LLAMA_URL doit désigner une origine HTTP sur loopback numérique.",
    );
  return url.origin;
}
const integer = (name: string, fallback: number, min: number, max: number) =>
  z.coerce
    .number()
    .int()
    .min(min)
    .max(max)
    .parse(process.env[name] ?? fallback);
export const config = {
  origin: loopback(process.env.LLAMA_URL ?? "http://127.0.0.1:8080"),
  port: integer("PORT", 3000, 1, 65535),
  context: integer("CONTEXT_TOKENS", 4096, 512, 131072),
  output: integer("MAX_TOKENS", 600, 128, 4096),
  timeout: integer("TIMEOUT_MS", 90000, 1000, 600000),
  temperature: z.coerce
    .number()
    .min(0)
    .max(2)
    .parse(process.env.TEMPERATURE ?? 0.2),
};
if (config.output >= config.context)
  throw Error("MAX_TOKENS doit être inférieur à CONTEXT_TOKENS.");
export class Failure extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
