# DevYourPrompt

Atelier local de coaching en rédaction de prompts. Le navigateur affiche l’analyse en français, les pistes pertinentes et, si nécessaire, une question de précision. Le texte et le retour sont conservés en mémoire pendant la session. Le thème est mémorisé par le navigateur.

## Démarrage

Depuis la racine du dépôt, avec Node.js 24 LTS et npm disponibles dans le terminal, et llama-server déjà lancé sur 127.0.0.1:8080 avec son modèle GGUF chargé :

```sh
npm install
npm start
```

Ouvrez **http://127.0.0.1:3000**. Rédigez le prompt dans l’éditeur, éventuellement avec son intention ou le modèle cible dans « Préciser le contexte ». Cliquez sur **Analyser le prompt** ou utilisez Ctrl/⌘ + Entrée. Modifiez le texte pour une nouvelle analyse. Le résultat correspond à la dernière soumission. Le Markdown est accepté en texte source.

Le démarrage compile le client et le serveur. Conservez les dépendances de développement pour cette distribution depuis les sources. Après installation, la compilation et l’inférence utilisent des ressources locales. Ctrl+C ferme l’application. Un serveur llama.cpp déjà en cours continue de fonctionner indépendamment.

## Configurer le modèle

Le réglage par défaut utilise le serveur existant. Pour modifier un réglage, copiez `.env.example` vers `.env` et relancez l’application. Utilisez des adresses loopback numériques. Le port de l’application est réglable avec PORT. Un runtime compatible doit fournir /health, /props, /v1/models, /apply-template, /tokenize et /v1/chat/completions avec JSON Schema.

Pour démarrer vous-même une instance distincte, renseignez LLAMA_BIN et MODEL_PATH dans .env avec des chemins absolus, choisissez un port libre dans LLAMA_URL, puis lancez `npm run model` dans un second terminal. La commande vérifie la lisibilité et la signature GGUF, lance le binaire sans shell et laisse llama.cpp vérifier le chargement effectif. Ctrl+C ferme cette instance. Si la mémoire est insuffisante, réduisez CONTEXT_TOKENS ou essayez GPU_LAYERS=0 pour le CPU. Le script utilise le fichier GGUF existant en mode hors ligne. Le modèle essayé est Qwen3 4B Q4_K_M.

## Commandes

| Commande | Usage |
|---|---|
| npm run dev | Express et middleware Vite sur une seule origine, surveillance du serveur |
| npm run build | Contrôle TypeScript strict et compilation dans dist |
| npm run lint | Vérification ESLint |
| npm test | Tests Vitest des schémas, rôles et protections |
| npm run test:failure | Après le build, démarrage éphémère avec un runtime inaccessible et vérification des erreurs HTTP |
| npm run test:live | Application et modèle actifs, prompts de référence, concurrence et annulation. PORT peut désigner une instance de test. |
| npm ci | Installation reproductible à partir du verrou npm |

## Organisation et sécurité

- `src/frontend/` contient l’éditeur React, le thème, la restitution et le composant Textarea adapté de shadcn/ui. Les données générées sont rendues en texte par React.
- `src/shared/schema.ts` définit le contrat strict des soumissions et des analyses.
- `src/backend/main.ts` sert les fichiers Vite et l’API, vérifie Host et Origin et exige un jeton de session locale pour l’analyse. Une seule inférence est admise à la fois.
- `src/backend/evaluation.ts` orchestre les contrôles d’entrée, la construction du contexte, le comptage des tokens du chat formaté et la validation finale. Le budget utilise le minimum entre la configuration et la capacité effective du runtime, avec une réserve pour la réponse. Les prompts trop longs sont refusés intégralement.
- `src/backend/llm.ts` encapsule Fetch, la découverte du modèle et la vérification de disponibilité. Les redirections sont refusées. `config.ts` valide les paramètres de l’environnement.
- `knowledge/` contient le référentiel pédagogique V1 et les exemples internes, chargés par `context.ts` au démarrage. Les exemples de test indépendants sont dans `scripts/live.mjs`.
- `src/backend/guardrails.ts` contrôle les secrets probables, certains détournements, certaines demandes dangereuses et les sorties qui enfreignent le contrat. Une erreur renvoie un diagnostic contrôlé. L’application ne journalise pas les prompts.
- `tests/`, `scripts/` et `.github/workflows/` contiennent les vérifications, l’utilitaire de lancement du modèle et la définition CI. Les validations de modèle nécessitent le runtime local.

Les motifs lexicaux ont des faux positifs et des faux négatifs, notamment pour les demandes citées, les secrets inhabituels et les paraphrases. JSON Schema encadre la forme et Zod la contrôle. La fidélité du retour et la détection sémantique restent imparfaites. Le modèle ne reçoit aucun outil. Le jeton et les contrôles HTTP protègent des appels ordinaires depuis d’autres origines web. Un processus exécuté sous le même compte peut contacter les ports locaux. Pour un serveur existant, ses journaux, son écoute réseau et ses options de confidentialité dépendent de sa propre configuration.

## Distribution et limites

Version de prototype 0.1.0, validée sur macOS Apple Silicon. Le rapport détaille les essais et les évolutions restantes. Pour mettre à jour le projet, récupérez les sources puis exécutez npm ci et npm start. Pour le retirer, arrêtez l’application et supprimez le dossier du projet. Effacer les données du site retire la préférence de thème. Le modèle et llama.cpp restent gérés séparément.

[Rapport de validation](docs/validation.md) · [Cahier des charges](docs/cahier_des_charges.md) · [Licences](docs/licences.md)
