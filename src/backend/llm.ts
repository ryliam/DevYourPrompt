import { z } from "zod";
import { config, Failure } from "./config.ts";
export async function request(
  path: string,
  signal: AbortSignal,
  body?: unknown,
) {
  const res = await fetch(config.origin + path, {
    signal,
    redirect: "error",
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok)
    throw new Failure(
      res.status === 503 ? 503 : 502,
      res.status === 503
        ? "Le modèle est indisponible ou en cours de chargement."
        : "Le serveur d’inférence a refusé la requête. Vérifiez le contexte et la mémoire disponible.",
    );
  return res.json() as Promise<unknown>;
}
export async function health(signal: AbortSignal) {
  const [, models, props] = await Promise.all(
    ["/health", "/v1/models", "/props"].map((path) => request(path, signal)),
  );
  const model = z
    .object({ data: z.array(z.object({ id: z.string() })).min(1) })
    .parse(models).data[0].id;
  const context = z
    .object({
      default_generation_settings: z.object({
        n_ctx: z.number().int().positive(),
      }),
    })
    .parse(props).default_generation_settings.n_ctx;
  return { model, context };
}
