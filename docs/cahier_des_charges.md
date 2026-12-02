# DevYourPrompt — Cahier des charges

| Information | Valeur |
|---|---|
| Version | 1.1 |
| Date | 2 décembre 2026 |
| Statut | Révision architecturale validée — conception |
| Produit | Application web locale de coaching en Prompt Engineering |

## 1. Contexte et vision

DevYourPrompt accompagne les utilisateurs dans la rédaction de leurs propres prompts. Il analyse leurs instructions, explique leurs qualités et leurs insuffisances et transmet les bonnes pratiques nécessaires pour devenir progressivement autonome.

Le produit n'est ni une plateforme de cours, ni une banque d'exercices, ni un chatbot chargé d'exécuter les instructions soumises. Il s'agit d'un espace de rédaction libre associé à un coach IA local.

## 2. Objectifs et périmètre

- Permettre la rédaction libre de prompts, sans sujet ni parcours imposé.
- Produire une analyse contextualisée, argumentée et compréhensible en langage naturel.
- Expliquer pourquoi une modification serait utile, sans réécrire systématiquement le prompt.
- Fonctionner hors ligne après installation et téléchargement manuel du modèle.
- Proposer une interface web locale moderne, légère et distribuable sur les ordinateurs personnels.
- Préserver la confidentialité des contenus et maîtriser les risques liés au LLM.

**Hors périmètre V1 :** exercices imposés, notes numériques, niveaux de maîtrise, classement, moteur de scoring même interne pour les prompts utilisateurs, gamification, exécution des prompts soumis, agents autonomes, services cloud obligatoires, fine-tuning initial et RAG obligatoire.

## 3. Utilisateurs et parcours

Le produit s'adresse aux débutants comme aux utilisateurs expérimentés souhaitant améliorer leurs instructions, indépendamment du domaine abordé.

1. L'utilisateur ouvre l'application et vérifie la disponibilité du modèle local.
2. Il rédige ou colle son prompt dans l'éditeur. Il peut préciser facultativement son intention ou le modèle cible.
3. Il déclenche l'analyse.
4. Le système vérifie l'entrée, construit le contexte et lance l'inférence locale.
5. Le système contrôle la réponse avant de la restituer.
6. L'utilisateur lit les explications, identifie les réflexes à acquérir et modifie librement son prompt.
7. Il peut relancer une analyse ou comparer ses versions si cette fonctionnalité est activée.

## 4. Exigences fonctionnelles

| ID | Exigence | Priorité |
|---|---|---|
| F01 | Éditeur de texte libre, multiligne, avec prise en charge du Markdown | P0 |
| F02 | Analyse à la demande du prompt, sans exécution de son contenu | P0 |
| F03 | Explication en langage naturel des qualités, ambiguïtés et insuffisances pertinentes | P0 |
| F04 | Recommandations argumentées et bonnes pratiques adaptées au besoin | P0 |
| F05 | Reconnaissance des prompts déjà satisfaisants, sans correction artificielle | P0 |
| F06 | Demande de précision ou analyse conditionnelle lorsque l'intention est incertaine | P0 |
| F07 | Indication de l'état du modèle, chargement, erreur et annulation de l'analyse | P0 |
| F08 | Configuration locale et sélection et vérification d’un modèle GGUF téléchargé manuellement | P0 |
| F09 | Contrôle des entrées et sorties, gestion sûre des échecs | P0 |
| F10 | Historique local facultatif, suppression et comparaison textuelle des versions | P1 |
| F11 | Proposition de reformulation uniquement à la demande, sans altérer l'intention | P1 |
| F12 | Thèmes clair et sombre, préférences d'interface | P1 |

P0 : indispensable à la première livraison ; P1 : évolution proche, non bloquante.

## 5. Expérience utilisateur

L'interface privilégie un environnement de rédaction moderne, inspiré des IDE, sans complexité technique visible. L'espace principal contient l'éditeur et un panneau de lecture de l'analyse. Le retour peut être structuré en paragraphes, points d'amélioration et conseils, mais ne doit jamais prendre la forme d'un tableau de notes, de jauges, de badges de maîtrise ou d'un verdict chiffré.

Le design doit proposer une typographie lisible, une hiérarchie claire, des raccourcis clavier, des états de chargement accessibles, des messages d'erreur compréhensibles sans animations décoratives. L'interface reste utilisable pendant l'inférence et permet l'annulation. Le texte soumis est conservé en cas d'erreur.

### Exemple de restitution attendue

Prompt : « Analyse mes données clients et propose une stratégie pour améliorer leur fidélisation. »

Analyse : « Votre objectif est identifiable : exploiter les données clients pour améliorer leur fidélisation. Cependant, la nature des données et les indicateurs disponibles ne sont pas précisés. Le modèle pourrait donc produire des recommandations génériques. Si vous disposez de données de transactions ou d'un indicateur de réachat, indiquez-les. Le réflexe à acquérir consiste à expliciter les informations disponibles avant de demander une analyse. »

Cet exemple est illustratif et non une sortie mesurée du modèle.

## 6. Architecture technique

Architecture locale, monolithique modulaire du point de vue applicatif, avec processus d'inférence séparé. Aucun service distant n'est nécessaire pendant l'utilisation normale.

```mermaid
flowchart TD
    U[Utilisateur] --> UI[React / TypeScript — navigateur local]
    UI --> B[Backend Node.js / Express]
    B --> I[Contrôles entrée]
    I --> C[Context Builder]
    K[Référentiel et exemples] --> C
    C --> L[llama-server / llama.cpp]
    M[Modèle GGUF] --> L
    L --> O[Validation et contrôles sortie]
    O --> R[Restitution pédagogique]
    R --> UI
    B -. Historique facultatif .-> S[(Stockage local facultatif)]
```

### Responsabilités

- Frontend : édition, affichage, interactions, état de la session.
- Runtime Manager : vérification de llama-server, sélection du binaire compatible, lancement et arrêt des processus gérés par l’application ; réutilisation possible d’un serveur local existant.
- Backend : orchestration des contrôles, construction du contexte, communication avec le runtime, validation et restitution ; aucun calcul de note utilisateur.
- llama.cpp : chargement GGUF, tokenisation et génération locale, avec accélération matérielle selon les capacités disponibles.
- Référentiel : connaissances et exemples versionnés, indépendants du modèle.
- Persistance : préférences et historique local facultatif ; aucun stockage obligatoire des prompts.

### Stack retenue pour la V1.1

| Couche | Technologies |
|---|---|
| Langage applicatif | TypeScript (frontend et backend) |
| Runtime | Node.js LTS |
| Frontend | React, Vite, Tailwind CSS, shadcn/ui, Lucide |
| Éditeur | Zone de texte multiligne Markdown ; CodeMirror 6 si nécessaire |
| Backend | Express, Fetch natif, node:fs, node:child_process |
| Inférence | llama.cpp, llama-server, GGUF |
| Context Engineering | Template literals TypeScript, Markdown, JSON |
| Validation | Zod, JSON Schema / GBNF selon compatibilité |
| Stockage | Fichiers locaux pour les préférences ; historique facultatif |
| Dépendances et distribution | npm, package-lock.json, GitHub |
| Qualité | TypeScript strict, ESLint, Vitest, tests end-to-end |
| Intégration continue | GitHub Actions, GitHub Releases |

Le frontend compilé par Vite est servi par Express sur une origine locale unique en production. Le navigateur communique avec Express, jamais directement avec le serveur d’inférence. React suffit à la gestion d’état initiale. Aucune bibliothèque d’animation n’est requise. Python, FastAPI, Pydantic, Jinja2, Tauri, Rust et PyInstaller ne sont plus des dépendances de production. Python reste facultatif pour la recherche et les benchmarks. Les versions exactes seront verrouillées après le prototype.

## 7. Conception du moteur IA

### 7.1. Rôle du modèle

Le LLM est un évaluateur pédagogique et non un agent exécutant. Il doit traiter le prompt utilisateur comme une donnée à analyser, identifier l'intention explicite ou probable, sélectionner les critères utiles, expliquer les observations et proposer des améliorations proportionnées. Il ne doit pas inventer le contexte, promettre des résultats ou présenter son diagnostic comme une vérité absolue.

### 7.2. Référentiel de connaissances

Le référentiel définit notamment : objectif, clarté, contexte, précision, cohérence, contraintes, format attendu, pertinence, concision, faisabilité et techniques avancées lorsqu'elles sont utiles. Ces dimensions sont des repères internes, jamais des axes de notation. Un prompt court peut être excellent ; un rôle, des exemples ou un format détaillé ne sont pas obligatoires pour toutes les tâches.

Le référentiel doit distinguer principes généraux, conseils dépendants du modèle cible et techniques spécifiques. Chaque règle significative doit être documentée, sourcée lorsque possible, versionnée et revue. Éviter les prescriptions universelles non démontrées.

### 7.3. Context Engineering

Le Context Builder assemble les instructions système, les principes pertinents, les exemples few-shot et le prompt utilisateur délimité comme donnée non fiable. Le budget de tokens doit réserver suffisamment d'espace à la réponse ; aucun tronquage silencieux du prompt n'est autorisé. Les exemples sont internes au produit et ne constituent pas des exercices utilisateurs.

```text
knowledge/
  identity.md
  principles.md
  evaluation_method.md
  pedagogy.md
  safety_policy.md
  examples.json
  manifest.json
```

### 7.4. Méthode d'analyse

1. Identifier la demande et les incertitudes significatives.
2. Examiner les éléments utiles au regard de cette intention.
3. Identifier les qualités et insuffisances réelles, avec justification.
4. Expliquer les conséquences potentielles des insuffisances.
5. Proposer des corrections actionnables et un réflexe transférable.
6. S'abstenir de corriger artificiellement ou demander une précision si nécessaire.

La méthode repose initialement sur le cadrage système et le few-shot, sans entraînement des poids. Un fine-tuning ne sera envisagé que si des erreurs persistantes et mesurées le justifient.

### 7.5. Contrat de sortie interne

```json
{
  "intent": "Objectif identifié ou incertain",
  "analysis": "Explication argumentée en langage naturel",
  "recommendations": ["Suggestion justifiée et applicable"],
  "learning_takeaway": "Bonne pratique transférable",
  "clarifying_question": null
}
```

Les recommandations peuvent être vides si aucune amélioration n'est nécessaire. Le schéma interne n'est pas affiché. Aucun champ score, niveau, grade ou classement n'est autorisé. Une grammaire contraint la syntaxe, pas la pertinence ni la sécurité sémantique. Zod vérifie les types, les tailles et les champs autorisés.

### 7.6. Sélection du modèle et configuration

Comparer plusieurs petits modèles instruct multilingues, notamment pour le français, en GGUF quantifié. Une plage initiale de 2 à 4 milliards de paramètres et une quantification 4 bits constituent des hypothèses à tester, pas des exigences définitives. Vérifier la licence de redistribution, la qualité des corrections, la compatibilité du chat template, la mémoire, la latence et la robustesse aux injections. Versionner le modèle, le hash, les paramètres d'inférence, le référentiel et les templates. La température, le contexte et les limites de génération seront calibrés expérimentalement.

## 8. Sécurité et confidentialité

### 8.1. Modèle de menace

Risques principaux : injection de prompt, détournement de la mission, production de contenu dangereux, fuite de données sensibles, sortie malformée, saturation mémoire, accès non autorisé aux services locaux et compromission des dépendances ou modèles téléchargés.

| Contrôle | Comportement attendu |
|---|---|
| Validation entrée | Vérifier types, taille, encodage, budget de tokens et contenu vide |
| Séparation instructions/données | Délimiter les prompts utilisateurs ; ne jamais leur donner le statut d'instructions système |
| Détection d'injection | Identifier les tentatives de détournement ; traiter les exemples légitimes comme données sans les exécuter |
| Détection de secrets | Avertir ou masquer les secrets probables avant transmission selon une politique documentée |
| Modération contextuelle | Éviter l'optimisation de demandes dangereuses ; ne pas bloquer un mot isolé hors contexte |
| Génération contrainte | Limiter la sortie au contrat autorisé |
| Validation sortie | Contrôler structure, contenu, fuite d'instructions et données sensibles avant affichage |
| Sanitisation UI | Échapper les contenus non fiables ; désactiver HTML actif et exécution de scripts |
| Isolation | Aucun outil système, accès réseau ou accès arbitraire aux fichiers pour le LLM |
| Sécurité HTTP locale | Services liés au loopback, contrôle d'origine et authentification locale adaptée ; requêtes limitées aux origines locales autorisées, protection contre les requêtes intersites |
| Limites ressources | Timeout, annulation, concurrence limitée et contrôle des tailles |

Le filtrage lexical/Regex est une première couche et ne suffit pas pour garantir la sécurité. Un classificateur sémantique local indépendant pourra compléter cette couche après validation de son efficacité, de ses faux positifs et de son coût matériel. Le modèle lui-même ne constitue pas l'unique barrière de sécurité.

En cas de sortie invalide, une nouvelle tentative bornée peut être effectuée ; si elle échoue, afficher un message contrôlé sans exposer la sortie brute. En cas de risque élevé, ne pas afficher de correction dangereuse ; expliquer la limite de manière neutre. Ne pas diffuser de fragments générés non contrôlés pendant le streaming.

### 8.2. Données et vie privée

Les prompts et analyses restent sur la machine. L'historique est désactivable et son activation doit être explicite. Prévoir suppression des sessions et des données enregistrées. Les logs techniques ne doivent pas contenir de prompts, secrets ou réponses brutes par défaut. Pas de télémétrie ni de compte obligatoire. Le stockage local n’est pas nécessairement chiffré par défaut : ne pas promettre un chiffrement inexistant ; évaluer le besoin de protection au repos. Les téléchargements initiaux et mises à jour nécessitent un accès réseau explicite, distinct de l'inférence.

## 9. Exigences non fonctionnelles

| ID | Exigence |
|---|---|
| NF01 | Fonctionnement sans Internet une fois les composants nécessaires installés |
| NF02 | Interface réactive pendant l'inférence et possibilité d'annulation |
| NF03 | Gestion compréhensible des erreurs : modèle absent, mémoire insuffisante, sortie invalide, processus indisponible |
| NF04 | Architecture testable, documentée, composants découplés |
| NF05 | Compatibilité française prioritaire ; autres langues selon benchmark |
| NF06 | Respect des licences et vérification d'intégrité des composants distribués |
| NF07 | Accessibilité clavier, contrastes lisibles et états compréhensibles |
| NF08 | Pas de transmission distante des prompts ni de dépendance à un service IA externe |

Configuration matérielle exploratoire : 8 Go de RAM minimum à valider, 16 Go recommandés pour les premiers tests ; CPU compatible obligatoire, GPU facultatif. Espace disque, temps de réponse et mémoire maximale seront mesurés sur des configurations représentatives avant fixation des seuils. Ne pas annoncer une compatibilité universelle avant validation.

## 10. Distribution et installation

### 10.1. Installation depuis le dépôt

Prérequis : Node.js LTS, npm, Git pour le clonage, et un binaire llama-server compatible. Le projet expose des scripts multiplateformes sans dépendance à un shell spécifique.

```bash
git clone <url-du-depot>
cd DevYourPrompt
npm install
npm start
```

Le script start doit préparer le build si nécessaire, démarrer Express et indiquer ou ouvrir l’adresse locale (par exemple http://127.0.0.1:3000). Un port indisponible doit être signalé ou remplacé proprement. En CI, npm ci assure une installation reproductible avec le fichier de verrouillage.

### 10.2. Distribution npm

À terme, publier un package précompilé incluant le frontend, le backend et le référentiel. Commandes cibles, non encore disponibles :

```bash
npm install -g devyourprompt
devyourprompt
```

Le lancement via npx devyourprompt pourra également être proposé. Aucun compilateur TypeScript ni Python ne doit être nécessaire à l’utilisateur du package publié. Node.js et npm restent des prérequis : cette approche vise d’abord les utilisateurs à l’aise avec un terminal.

### 10.3. Modèle et runtime

L’utilisateur télécharge lui-même un modèle GGUF auprès d’une source de confiance, vérifie sa licence et son intégrité lorsque le fournisseur publie un hash, puis renseigne son chemin local. L’interface fournit une liste de modèles testés et une aide à la configuration. Le fichier n’est ni inclus dans npm ni copié inutilement. Le backend vérifie existence, format, droits de lecture, compatibilité et disponibilité du modèle ; il n’accepte que des chemins explicitement configurés, jamais une commande arbitraire issue du prompt. Un navigateur ne fournit pas nécessairement le chemin absolu d’un fichier sélectionné : prévoir une saisie de chemin ou une configuration CLI, sans téléverser le modèle.

Le Runtime Manager doit prendre en charge un llama-server existant ou un binaire local configuré. L’automatisation du téléchargement des binaires est une évolution à confirmer ; elle devra vérifier les versions, licences et empreintes d’intégrité. Lancer les exécutables avec des arguments séparés, sans shell, sur loopback ; limiter les permissions et ne terminer que les processus gérés par l’application. Prévoir un diagnostic mémoire, un repli CPU et des erreurs explicites.

### 10.4. Compatibilité et cycle de vie

Cibles : Windows, macOS et Linux, selon les architectures et accélérateurs réellement testés (CPU, Metal, CUDA, Vulkan). Le fonctionnement hors ligne doit être possible après installation des dépendances, du runtime et du modèle. Documenter les mises à jour, la désinstallation, les licences et la suppression des données locales. Aucune compatibilité universelle n’est annoncée avant les tests sur machines propres.

## 11. Qualité et validation du modèle

Le benchmark interne mesure la qualité de l'évaluateur, jamais le niveau de l'utilisateur. Constituer un corpus initial de 100 à 300 prompts de référence (objectif indicatif) avec analyses humaines attendues, exemples courts et longs, intentions ambiguës, domaines variés, prompts déjà satisfaisants et cas adversariaux. Séparer exemples de cadrage et jeux de validation/test pour limiter les fuites. Faire revoir un sous-ensemble par plusieurs annotateurs si possible.

Mesurer : pertinence des observations, erreurs inventées, recommandations actionnables, fidélité à l'intention, absence de corrections inutiles, stabilité entre exécutions, conformité JSON, faux positifs et faux négatifs des protections, succès des tentatives de détournement, latence, mémoire et coût matériel. Les métriques sont réservées au développement et ne deviennent jamais une notation de prompts dans le produit.

Prévoir des tests unitaires des schémas et contrôles, tests d'intégration avec llama-server, tests UI et end-to-end, tests adversariaux, tests d'installation sur machines propres et tests hors ligne. Les seuils de qualité et de performance seront définis avant la validation finale à partir du prototype et du corpus.

## 12. Critères d'acceptation du MVP

- Un utilisateur peut installer et lancer l'application sur chaque plateforme annoncée, avec Node.js LTS et npm comme prérequis documentés.
- Après installation du modèle, une analyse fonctionne sans réseau.
- Un prompt libre reçoit une explication compréhensible, contextualisée et fidèle à son intention.
- Un prompt simple et suffisant ne reçoit pas de critiques artificielles.
- Un prompt ambigu déclenche une analyse conditionnelle ou une demande de précision.
- Aucun score, grade, niveau de maîtrise ou moteur de notation utilisateur n'existe dans le contrat ou l'interface.
- Une instruction soumise ne provoque aucune exécution de commande ni d'action externe.
- Les cas adversariaux du corpus sont testés ; les sorties bloquées ou invalides ne sont pas affichées à l'état brut.
- L'annulation et les erreurs préservent le texte rédigé ; les processus sont arrêtés proprement.
- Les seuils techniques fixés pour le benchmark et la plateforme cible sont atteints et documentés avant publication.

## 13. Organisation du dépôt

```text
DevYourPrompt/
  src/
    frontend/
    backend/
      api/
      core/
      llm/
      guardrails/
      runtime/
      storage/
    shared/
      schemas/
      types/
  knowledge/
  benchmarks/
  tests/
  scripts/
  docs/
    cahier_des_charges.md
    architecture.md
    security.md
  .github/workflows/
  package.json
  package-lock.json
  tsconfig.json
  vite.config.ts
  README.md
  LICENSE
```

## 14. Plan de réalisation

| Phase | Livrable |
|---|---|
| 1 — Cadrage | Référentiel, méthode pédagogique, contrat de réponse et corpus de validation |
| 2 — Prototype IA | Inférence llama.cpp, comparaison des modèles, premiers tests de qualité |
| 3 — Sécurité | Contrôles d'entrée/sortie, tests adversariaux, politique d'échec sûr |
| 4 — Interface | Éditeur moderne, restitution naturelle, gestion de l'état et erreurs |
| 5 — Intégration web locale | Orchestration locale, packaging, installation et tests hors ligne |
| 6 — Validation | Benchmark final, tests de régression, documentation et première release |

Aucune échéance n'est fixée à ce stade. Chaque phase produit un résultat vérifiable avant le passage à la suivante.

## 15. Risques et décisions ouvertes

| Risque | Mesure proposée |
|---|---|
| Petit LLM insuffisamment fiable | Benchmark, amélioration du référentiel, changement de modèle si nécessaire |
| Corrections génériques ou excessives | Exemples contrastés, tests de pertinence, règle de proportionnalité |
| Injection ou contenu dangereux | Défense en profondeur, isolation, tests adversariaux, échec sûr |
| Latence ou mémoire excessives | Quantification, budget de contexte, tests matériels, repli adapté |
| Packaging multiplateforme complexe | Prototype précoce du Runtime Manager, vérification des binaires et tests par plateforme |
| Historique contenant des secrets | Stockage facultatif, suppression, logs minimisés |
| Évolution des modèles et dépendances | Versions verrouillées, hash, tests de régression et revue des licences |

**Décisions validées :** fonctionnement local, llama.cpp, rédaction libre, absence d'exercices et de toute notation utilisateur, explications pédagogiques en langage naturel, interface moderne sans animations obligatoires, application web locale, TypeScript de bout en bout, Node.js/Express, React/Vite/Tailwind/shadcn/ui, Zod, npm, téléchargement manuel du GGUF, référentiel interne et contrôles de sécurité.

**Propositions à confirmer par prototype :** génération structurée, modèle et quantification, classificateur de sécurité, configuration matérielle minimale, plateformes de lancement, historique, gestion des binaires llama.cpp et modalités de publication npm. Aucun benchmark ni test de compatibilité n'a encore été réalisé dans le cadre de ce document.

## 16. Livrables attendus

Code source versionné, référentiel documenté, corpus et rapport de benchmark, tests automatisés, documentation d'architecture et de sécurité, guide utilisateur, package npm et procédure d’installation validés pour les plateformes annoncées, notes de version et inventaire des licences.

Le projet est réussi lorsque l'utilisateur comprend mieux comment rédiger ses instructions et peut transférer les bonnes pratiques à ses prochains prompts, sans dépendre d'un score ni d'une réécriture automatique.
