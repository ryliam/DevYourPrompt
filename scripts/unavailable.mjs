import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { createServer } from "node:net";
// Réserver une destination locale qui refuse toute connexion HTTP.
const unavailable = createServer((socket) => socket.destroy());
unavailable.listen(0, "127.0.0.1");
await once(unavailable, "listening");
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const url = `http://127.0.0.1:${port}`;
const app = spawn(process.execPath, ["dist/server/backend/main.js"], {
  env: {
    ...process.env,
    PORT: String(port),
    LLAMA_URL: `http://127.0.0.1:${unavailable.address().port}`,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await once(app.stdout, "data", { signal: AbortSignal.timeout(6000) });
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await fetch(url + "/api/health")).status, 503);
  assert.equal(
    (
      await fetch(url + "/api/session", {
        headers: { Origin: "https://example.org" },
      })
    ).status,
    403,
  );
  const { token } = await (await fetch(url + "/api/session")).json();
  const post = (body, credentials = {}) =>
    fetch(url + "/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...credentials },
      body,
    });
  assert.equal((await post("{}")).status, 403);
  const headers = { "x-local-token": token };
  assert.equal((await post("{", headers)).status, 400);
  assert.equal(
    (await post(JSON.stringify({ prompt: "x".repeat(85000) }), headers)).status,
    413,
  );
  const response = await post(
    JSON.stringify({ prompt: "Rédige un résumé." }),
    headers,
  );
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /modèle/);
  console.log(
    "Interface disponible, panne du runtime, origine, jeton, taille et JSON vérifiés.",
  );
} finally {
  app.kill();
  unavailable.close();
}
