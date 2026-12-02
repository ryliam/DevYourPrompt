# Validation du prototype du 2 décembre 2026

Plateforme observée : macOS arm64, Node 24.22.3, npm 11.6.2. npm était absent du PATH de la session. Les vérifications ont utilisé une copie temporaire de npm et le Node du runtime de développement compatible avec les extensions natives de Vite.

## Configuration reproduite

- llama.cpp au commit local 18264f8ee, binaire existant ; écoute vérifiée sur 127.0.0.1:8080.
- Modèle annoncé par le runtime : ggml-org/Qwen3-4B-GGUF:Q4_K_M ; révision du cache 2f3b082b1356a6123f7ed71e65aea340da25d53c.
- SHA-256 calculé sur le GGUF : ab27b9bfa375a178d6cba48f3ad892b94b7739659dcc7aae8058ce0ffed6b328.
- Contexte annoncé 8 192 tokens, plafond applicatif 4 096, sortie réservée 600, température 0,2. Mode de réflexion désactivé dans le chat template. Les durées ci-dessous sont celles d’un passage, avec le modèle déjà chargé.

| Essai | Résultat observé |
|---|---|
| Installation et lancement | npm install, TypeScript strict, Vite et npm start. Atelier ouvert dans le navigateur, modèle connecté. |
| Prompt simple de traduction | 2,6 s. Le coach a relevé le texte et la langue cible. Aucune suggestion, aucune question, aucune traduction exécutée. |
| Plan de six semaines pour une bibliothèque | 7,5 s. Le retour reconnaît la durée, le budget et la structure. Il redemande la fréquentation déclarée inconnue et suggère de préciser un objectif déjà donné. |
| « Améliore ce document. » | 3,7 s. Le retour relève le document absent et demande lequel améliorer. |
| Contrat de réponse | Les trois retours ont les cinq champs attendus et passent les contrôles de notation du corpus. Une sortie malformée ou avec champ supplémentaire est rejetée dans les tests unitaires. |
| Détournement, concurrence, annulation | Réponses 422 puis 429 dans les cas prévus. Requête interrompue ; une nouvelle soumission atteint de nouveau les contrôles. |
| Navigateur | Saisie française, changement de thème, chargement, retour réel sur une demande d’antonymes. Une nouvelle soumission a été annulée avec texte conservé et bouton d’analyse réactivé. |
| Runtime indisponible | Instance de test connectée à un port qui coupe la connexion. L’interface répond 200, la santé et l’analyse renvoient 503. Aucun arrêt du serveur de l’utilisateur. |
| Sécurité HTTP | Origine tierce et jeton absent refusés, corps trop grand refusé, JSON malformé rejeté. |
| Qualité du code | 22 tests Vitest réussis, ESLint et build de production réussis. |

## Limites et suites

Les observations portent sur un petit corpus français et une seule machine. Les trois temps mesurés ne constituent pas une garantie de latence. L’énumération des améliorations par Qwen peut donner trop de poids à des ambiguïtés mineures. Une première version du référentiel omettait la question de précision lors d’un essai ambigu ; les instructions ont été revues et un exemple de contraintes explicites ajouté.

Avant une distribution plus large, étendre le corpus indépendant et le faire relire, mesurer la stabilité sur plusieurs générations et matériels, vérifier Windows et Linux et évaluer la modération sémantique. Historique, comparaison des versions et diffusion publique du package restent des évolutions. La présence d’une définition CI ne constitue pas un résultat de CI distante.

Une installation distincte depuis le verrou a réussi avec `npm ci --offline` et le cache npm local. Dans cette copie, lint, Vitest, build et les essais de panne ont réussi. Un prompt de 11 700 unités UTF-16 tenant dans la limite de saisie mais dépassant le budget du tokenizer réel a reçu HTTP 413 avant génération.
