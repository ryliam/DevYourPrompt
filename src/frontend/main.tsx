import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Feather,
  LockKeyhole,
  Moon,
  PanelTop,
  PencilLine,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Square,
} from "lucide-react";
import type { Feedback } from "../shared/schema.ts";
import { Textarea } from "./components/ui/textarea.tsx";
import "./style.css";

type Health = { available: boolean; model?: string };
function App() {
  const [prompt, setPrompt] = useState("");
  const [intention, setIntention] = useState("");
  const [cible, setCible] = useState("");
  const [health, setHealth] = useState<Health | null>(null);
  const [result, setResult] = useState<Feedback | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dark, setDark] = useState(() =>
    localStorage.theme
      ? localStorage.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const active = useRef<AbortController | null>(null);
  const cancelInfo = useRef<{ id: string; token: string } | null>(null);
  function cancel() {
    active.current?.abort();
    const info = cancelInfo.current;
    if (info)
      void fetch("/api/cancel", {
        method: "POST",
        headers: { "x-local-token": info.token, "x-request-id": info.id },
      }).catch(() => {});
  }
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      try {
        const r = await fetch("/api/health", { signal: controller.signal });
        setHealth(await r.json());
      } catch {
        if (!controller.signal.aborted) setHealth({ available: false });
      }
    }
    void check();
    const timer = setInterval(check, 12000);
    return () => {
      clearInterval(timer);
      controller.abort();
      active.current?.abort();
    };
  }, []);
  async function analyze() {
    if (!prompt.trim() || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setNotice("");
    setResult(null);
    try {
      const { token } = await (
        await fetch("/api/session", { signal: controller.signal })
      ).json();
      const id = crypto.randomUUID();
      cancelInfo.current = { id, token };
      const response = await fetch("/api/analyze", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-local-token": token,
          "x-request-id": id,
        },
        body: JSON.stringify({ prompt, intention, cible }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Analyse indisponible.");
      setResult(data);
    } catch (error) {
      setNotice(
        controller.signal.aborted
          ? "Analyse annulée. Votre texte est conservé."
          : error instanceof TypeError
            ? "Connexion à l’application interrompue."
            : error instanceof Error
              ? error.message
              : "Analyse indisponible.",
      );
    } finally {
      cancelInfo.current = null;
      active.current = null;
      setBusy(false);
    }
  }
  return (
    <>
      <header>
        <div className="bar">
          <span className="brand">
            <span className="logo">
              <Feather size={20} />
            </span>
            DevYourPrompt
          </span>
          <button
            className="theme"
            onClick={() => setDark(!dark)}
            aria-label={
              dark ? "Activer le thème clair" : "Activer le thème sombre"
            }
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <h1>Atelier de prompts</h1>
            <p>
              Rédigez une instruction et explorez le retour de votre coach
              local.
            </p>
          </div>
          <div className="model" title={health?.model}>
            <i data-online={health?.available} />
            {health === null
              ? "Vérification du modèle"
              : health.available
                ? "Modèle connecté"
                : "Modèle indisponible"}
          </div>
        </div>
        {health?.available === false && (
          <aside role="status">
            Vérifiez que llama-server est lancé à l’adresse de votre fichier
            .env. Pour le démarrer, renseignez LLAMA_BIN et MODEL_PATH puis
            exécutez <code>npm run model</code>.
          </aside>
        )}
        <div className="panels">
          <section>
            <div className="panel-title">
              <PencilLine />
              <h2>
                <label htmlFor="prompt">Votre prompt</label>
              </h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void analyze();
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void analyze();
                }
              }}
            >
              <Textarea
                id="prompt"
                maxLength={12000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Écrivez ou collez votre prompt ici…"
                spellCheck
              />
              <div className="meta">
                <span>Markdown accepté</span>
                <span>{prompt.length.toLocaleString("fr-FR")} / 12 000</span>
              </div>
              <details>
                <summary>
                  <SlidersHorizontal size={16} /> Préciser le contexte
                </summary>
                <label>
                  Intention <small>(facultatif)</small>
                  <input
                    maxLength={600}
                    value={intention}
                    onChange={(e) => setIntention(e.target.value)}
                  />
                </label>
                <label>
                  Modèle cible <small>(facultatif)</small>
                  <input
                    maxLength={120}
                    value={cible}
                    onChange={(e) => setCible(e.target.value)}
                  />
                </label>
              </details>
              <div className="actions">
                {busy ? (
                  <button
                    type="button"
                    className="primary"
                    onClick={(e) => {
                      e.preventDefault();
                      cancel();
                    }}
                  >
                    <Square size={15} />
                    Annuler l’analyse
                  </button>
                ) : (
                  <button className="primary" disabled={!prompt.trim()}>
                    <Sparkles size={17} />
                    Analyser le prompt
                  </button>
                )}
                <small>Ctrl / ⌘ + Entrée</small>
              </div>
            </form>
          </section>
          <section className="feedback">
            <div className="panel-title">
              <BookOpen />
              <h2>Retour du coach</h2>
            </div>
            <div className="reader" aria-live="polite" aria-busy={busy}>
              {result ? (
                <article>
                  <h3>Intention</h3>
                  <p>{result.intent}</p>
                  <h3>Analyse</h3>
                  <p>{result.analysis}</p>
                  {result.recommendations.length > 0 && (
                    <>
                      <h3>Pistes d’amélioration</h3>
                      <ul>
                        {result.recommendations.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  <h3>Réflexe à retenir</h3>
                  <p>{result.learning_takeaway}</p>
                  {result.clarifying_question && (
                    <>
                      <h3>À préciser</h3>
                      <p>{result.clarifying_question}</p>
                    </>
                  )}
                </article>
              ) : (
                <div className="empty">
                  <PanelTop />
                  <h3>
                    {busy
                      ? "Analyse en cours…"
                      : notice
                        ? "Analyse interrompue"
                        : "En attente de votre prompt"}
                  </h3>
                  <p>
                    {busy
                      ? "Le modèle local prépare son retour."
                      : notice || "Votre analyse apparaîtra ici après l’envoi."}
                  </p>
                </div>
              )}
            </div>
            <span className="sr-only" role="status">
              {busy ? "Analyse en cours." : ""}
            </span>
          </section>
        </div>
        <footer>
          <LockKeyhole size={15} /> Votre prompt et son analyse restent sur cet
          ordinateur.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
