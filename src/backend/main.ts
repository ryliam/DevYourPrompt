import express, { type ErrorRequestHandler } from "express";
import { randomBytes, randomUUID } from "node:crypto";
import { config, Failure } from "./config.ts";
import { health } from "./llm.ts";
import { evaluate } from "./evaluation.ts";
const app = express();
const token = randomBytes(32).toString("hex");
const authority = `127.0.0.1:${config.port}`;
const dev = process.argv.includes("--dev");
app.disable("x-powered-by");
app.use((req, res, next) => {
  if (
    req.headers.host !== authority ||
    (req.headers.origin && req.headers.origin !== `http://${authority}`) ||
    req.headers["sec-fetch-site"] === "cross-site"
  ) {
    res.status(403).end();
    return;
  }
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
  });
  if (!dev)
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    );
  next();
});
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/session", (_req, res) => {
  res.json({ token });
});
app.get("/api/health", async (_req, res) => {
  try {
    res.json({ available: true, ...(await health(AbortSignal.timeout(3500))) });
  } catch {
    res.status(503).json({ available: false });
  }
});
let running: { id: string; controller: AbortController } | undefined;
app.post("/api/cancel", (req, res) => {
  if (req.headers["x-local-token"] !== token) {
    res.status(403).end();
    return;
  }
  if (running && req.headers["x-request-id"] === running.id)
    running.controller.abort();
  res.status(204).end();
});
app.post(
  "/api/analyze",
  (req, res, next) => {
    if (req.headers["x-local-token"] !== token) {
      res
        .status(403)
        .json({ error: "Rechargez la page pour renouveler la session." });
      return;
    }
    if (!req.is("application/json")) {
      res.status(415).json({ error: "Format JSON requis." });
      return;
    }
    next();
  },
  express.json({ limit: "80kb", inflate: false }),
  async (req, res) => {
    if (running)
      throw new Failure(
        429,
        "Une analyse est déjà en cours. Réessayez dans un instant.",
      );
    const controller = new AbortController();
    running = { id: req.get("x-request-id") ?? randomUUID(), controller };
    const timeout = AbortSignal.timeout(config.timeout);
    res.once("close", () => controller.abort());
    try {
      res.json(
        await evaluate(req.body, AbortSignal.any([controller.signal, timeout])),
      );
    } catch (error) {
      if (controller.signal.aborted) {
        if (!res.destroyed) res.status(409).json({ error: "Analyse annulée." });
        return;
      }
      if (timeout.aborted)
        throw new Failure(
          504,
          "Le délai d’analyse est dépassé. Raccourcissez le prompt ou augmentez TIMEOUT_MS.",
        );
      if (error instanceof TypeError)
        throw new Failure(
          503,
          "Connexion au modèle interrompue. Vérifiez llama-server puis réessayez.",
        );
      throw error;
    } finally {
      running = undefined;
    }
  },
);
const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  if (res.headersSent) { _next(err); return; }
  const status =
    err instanceof Failure
      ? err.status
      : err.type === "entity.too.large"
        ? 413
        : err.type === "entity.parse.failed"
          ? 400
          : 502;
  res
    .status(status)
    .json({
      error:
        err instanceof Failure
          ? err.message
          : status === 413
            ? "La requête est trop volumineuse."
            : status === 400
              ? "Le document JSON est invalide."
              : "Réponse du serveur local incompatible ou illisible.",
    });
};
app.use(errors);
if (dev) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    configLoader: "runner",
    server: { middlewareMode: true, hmr: false },
  });
  app.use(vite.middlewares);
} else app.use(express.static("dist/web"));
const server = app.listen(config.port, "127.0.0.1", (error?: Error) => {
  if (!error) console.log(`DevYourPrompt · http://${authority}`);
});
server.on("error", () => {
  console.error("Démarrage impossible. Vérifiez le port configuré dans .env.");
  process.exitCode = 1;
});
