import { open } from "node:fs/promises";
import { spawn } from "node:child_process";
const path = process.env.MODEL_PATH;
if (!path)
  throw Error(
    "Renseignez MODEL_PATH dans .env avec le chemin du fichier GGUF.",
  );
const file = await open(path, "r");
try {
  const header = Buffer.alloc(4);
  await file.read(header, 0, 4, 0);
  if (header.toString() !== "GGUF") throw Error("Format GGUF attendu.");
} finally {
  await file.close();
}
const url = new URL(process.env.LLAMA_URL ?? "http://127.0.0.1:8080");
if (url.protocol !== "http:" || !["127.0.0.1", "[::1]"].includes(url.hostname))
  throw Error("Adresse loopback requise.");
const args = [
  "-m",
  path,
  "--host",
  url.hostname.replace(/[\[\]]/g, ""),
  "--port",
  url.port || "80",
  "-c",
  process.env.CONTEXT_TOKENS ?? "4096",
  "-np",
  "1",
  "--no-webui",
  "--offline",
  "--log-disable",
];
if (process.env.GPU_LAYERS) args.push("-ngl", process.env.GPU_LAYERS);
const child = spawn(process.env.LLAMA_BIN || "llama-server", args, {
  stdio: "inherit",
});
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("error", () => {
  console.error("Binaire inaccessible. Vérifiez LLAMA_BIN.");
  process.exitCode = 1;
});
child.on("exit", (code, signal) => {
  if (code && !signal)
    console.error(
      "Échec du runtime. Vérifiez le port, la mémoire et le modèle. Pour le CPU, configurez GPU_LAYERS=0.",
    );
  process.exitCode = code ?? 0;
});
