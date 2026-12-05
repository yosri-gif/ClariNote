# ClariNote

**Du texte brut aux idées essentielles.**

ClariNote est une application mobile qui transforme un texte en **titre**, **résumé en français** et **mots-clés** grâce à un modèle exécuté localement avec Ollama.

Ce dépôt réunit les deux composants du même projet : une interface **NativeScript** et une API **Node.js / Express**. Le modèle tourne sur l'ordinateur qui héberge Ollama, pas sur le téléphone.

> **État du projet : prototype en développement.** L'API a déjà produit des analyses lors de tests manuels et l'interface Android a été lancée sur émulateur. Un dépassement du délai d'attente a été observé depuis le mobile ; sa cause reste à diagnostiquer. Le projet n'est pas présenté comme une application prête pour la production.

## Fonctionnalités

- Saisie d'un texte sur plusieurs lignes.
- Génération d'un titre court, d'un résumé et d'une liste de mots-clés.
- Réponse JSON structurée demandée au modèle.
- Indicateur de chargement et bouton désactivé pendant une analyse.
- Validation des textes vides et affichage des erreurs.
- Inférence locale : aucun service d'IA hébergé ni clé d'API externe n'est nécessaire dans la configuration fournie.

## Architecture

```mermaid
flowchart LR
    U[Utilisateur] --> M[ClariNote · NativeScript]
    M -->|POST /analyser| A[API Express · port 3000]
    A -->|POST /api/generate| O[Ollama · port 11434]
    O --> L[llama3.2:3b]
    L --> O
    O --> A
    A -->|titre · resume · motsCles| M
```

Dans l'environnement de développement d'origine, l'API fonctionne sous Windows, Ollama sous Ubuntu / WSL et l'application dans l'émulateur Android.

```text
ClariNote/
├── clarinote api/
│   ├── server.js                 # Routes Express et appel à Ollama
│   ├── package.json
│   └── package-lock.json
├── clarinotemobile/
│   ├── app/
│   │   ├── main-page.xml         # Écran de saisie et résultats
│   │   └── main-page.js          # État de l'écran et appel HTTP
│   ├── App_Resources/            # Ressources Android et iOS
│   ├── nativescript.config.ts
│   └── package.json
├── .github/workflows/checks.yml  # Vérifications statiques
├── .gitignore
└── README.md
```

Les deux composants ont leurs propres dépendances : il faut installer chacun séparément. `node_modules`, les plateformes générées et les binaires Android ne sont pas versionnés.

## Technologies

| Composant | Technologie |
| --- | --- |
| Interface mobile | NativeScript Core 9.1, JavaScript, XML |
| Serveur | Node.js, Express 5 |
| Modèle local | Ollama avec `llama3.2:3b` |
| Communication | HTTP et JSON |
| Cible testée auparavant | Émulateur Android sous Windows |

Les versions exactes des dépendances sont enregistrées dans les fichiers `package-lock.json`.

## Prérequis

- Git et Node.js **22 ou 24** avec npm ; le serveur utilise `fetch` intégré à Node.js.
- [Ollama](https://ollama.com/) installé sur la machine ou sous WSL.
- [NativeScript CLI](https://docs.nativescript.org/setup/) ; la CLI utilisée initialement était `9.0.6`.
- Android Studio, Android SDK, JDK compatible et un émulateur configuré.
- Assez de mémoire pour exécuter le modèle et l'émulateur simultanément. Un GPU peut accélérer l'inférence, mais n'est pas obligatoire.

Les ressources iOS sont incluses dans le projet NativeScript, mais **iOS n'a pas été testé**. Une compilation iOS locale nécessite macOS et les outils Apple.

## Démarrage

### 1. Récupérer le projet

```powershell
git clone https://github.com/yosri-gif/ClariNote.git
cd ClariNote
```

### 2. Préparer Ollama

Dans le terminal où Ollama est installé, par exemple Ubuntu / WSL :

```bash
ollama pull llama3.2:3b
ollama list
```

Si le service Ollama n'est pas déjà lancé :

```bash
ollama serve
```

Dans PowerShell sous Windows, vérifier que le serveur peut atteindre Ollama :

```powershell
curl.exe http://localhost:11434/api/tags
```

La réponse doit contenir `llama3.2:3b`. Si cette commande échoue, résoudre la connexion Windows / WSL avant de tester le mobile.

### 3. Démarrer l'API

Depuis la racine du dépôt, dans un terminal PowerShell :

```powershell
cd "clarinote api"
npm ci
npm start
```

Laisser ce terminal ouvert. Vérifier [http://localhost:3000/](http://localhost:3000/) :

```json
{ "message": "API prête !" }
```

Cette route vérifie uniquement que l'API répond ; elle ne teste pas Ollama.

### 4. Démarrer le mobile

Si nécessaire, installer la CLI utilisée pour le projet :

```powershell
npm install -g nativescript@9.0.6
```

Dans un deuxième terminal, depuis la racine du dépôt :

```powershell
cd clarinotemobile
npm ci
ns doctor android
```

Ouvrir Android Studio → **Device Manager**, démarrer un émulateur et attendre son écran d'accueil. Puis lancer :

```powershell
ns run android
```

Saisir un texte court, appuyer sur **Analyser** et attendre la réponse. Le premier appel peut inclure le chargement du modèle en mémoire.

## Adresses et configuration

| Réglage | Valeur actuelle | Emplacement |
| --- | --- | --- |
| Port API | `3000` | `clarinote api/server.js` |
| Adresse Ollama vue par l'API | `http://localhost:11434/api/generate` | `clarinote api/server.js` |
| Modèle | `llama3.2:3b` | `clarinote api/server.js` |
| API vue par l'émulateur | `http://10.0.2.2:3000/analyser` | `clarinotemobile/app/main-page.js` |
| Délai HTTP mobile | `180000` ms, soit 3 minutes | `clarinotemobile/app/main-page.js` |

`10.0.2.2` est l'adresse spéciale de l'hôte Windows depuis l'émulateur Android. `localhost` dans l'émulateur désignerait l'émulateur lui-même. Voir la [documentation Android](https://developer.android.com/studio/run/emulator-networking-address).

Sur un téléphone physique, adapter l'URL à l'adresse réseau de l'ordinateur et vérifier que les appareils peuvent communiquer. Cette configuration n'a pas été validée dans ce projet.

## Contrat de l'API

### `GET /`

Retourne un message de disponibilité du serveur.

### `POST /analyser`

En-tête : `Content-Type: application/json`

Corps :

```json
{
  "texte": "Une école lance une application mobile pour aider les élèves à suivre leurs devoirs et recevoir des rappels."
}
```

Exemple de réponse **illustratif**, dont la formulation dépend du modèle :

```json
{
  "titre": "Une application pour suivre les devoirs",
  "resume": "Une école propose une application pour suivre les devoirs et recevoir des rappels.",
  "motsCles": ["école", "application mobile", "devoirs", "rappels"]
}
```

| Statut | Signification |
| --- | --- |
| `200` | Analyse renvoyée |
| `400` | Champ `texte` absent, vide ou de type incorrect |
| `502` | Échec de l'appel à Ollama ou du décodage de sa réponse |

Le parseur JSON d'Express peut aussi rejeter un JSON mal formé ou un corps trop volumineux. Ces erreurs ne disposent pas encore d'un format JSON personnalisé.

### Test depuis PowerShell

```powershell
$corps = @{
    texte = "Une école lance une application pour suivre les devoirs."
} | ConvertTo-Json

Invoke-RestMethod `
    -Uri "http://localhost:3000/analyser" `
    -Method Post `
    -ContentType "application/json; charset=utf-8" `
    -Body ([System.Text.Encoding]::UTF8.GetBytes($corps)) |
    ConvertTo-Json -Depth 5
```

## Vérifications et limites

La CI vérifie la syntaxe JavaScript, la cohérence des noms npm et la validité des fichiers JSON/XML. Elle **ne lance ni Ollama ni l'émulateur** et ne constitue pas un test complet de l'application.

Vérification locale de l'API :

```powershell
cd "clarinote api"
npm run check
```

Avant de considérer une version comme fonctionnelle de bout en bout, vérifier :

1. Que l'API répond à `GET /`.
2. Qu'un texte vide est rejeté.
3. Qu'un texte court produit les trois champs depuis PowerShell.
4. Que le même texte produit un résultat depuis le mobile.
5. Qu'une panne de l'API affiche une erreur et réactive le bouton.

### Délai d'attente dépassé

Un `SocketTimeoutException: timeout` a été observé lors des essais mobiles. **La cause n'est pas établie** : le chargement du modèle, les ressources disponibles, une requête bloquée ou la connexion sont des pistes à distinguer.

- Dans Chrome **de l'émulateur**, ouvrir `http://10.0.2.2:3000/`.
- Tester `/analyser` depuis PowerShell avec une seule phrase.
- Vérifier le terminal du serveur pour les erreurs.
- Pendant une demande, lancer `ollama ps` pour observer le modèle chargé et le processeur utilisé.
- Éviter les demandes simultanées pendant le diagnostic.

Augmenter le délai mobile ne démontre pas que le problème est résolu. Le serveur ne définit pas encore de délai explicite ni d'annulation liée à la déconnexion du client.

### Portée de cette version

- Configuration prévue pour le développement local en HTTP.
- Pas d'authentification, de limitation de débit ni d'historique persistant.
- Ne pas exposer directement cette API sur Internet ; un déploiement public nécessiterait notamment HTTPS, authentification et limites de requêtes.
- Le code ne sauvegarde pas explicitement les textes, mais leur transport vers l'API locale est en HTTP.
- Les résumés générés peuvent omettre ou reformuler des informations : vérifier les résultats avant réutilisation.
- Les dépendances nécessitent un suivi de sécurité ; la CI actuelle n'est pas un audit de sécurité.

## Pistes d'évolution

- Diagnostiquer et corriger le délai d'attente de bout en bout.
- Rendre l'adresse de l'API et le modèle configurables.
- Ajouter des tests automatisés de l'API avec un service Ollama simulé.
- Améliorer les messages d'erreur et permettre l'annulation d'une analyse.
- Ajouter la copie du résumé et des mots-clés.
- Valider une installation Android sur un appareil physique.

## Auteur

Projet réalisé par [yosri-gif](https://github.com/yosri-gif), pour explorer le développement mobile et l'intégration d'un modèle de langage local.

Le dépôt n'ajoute pas de licence globale à cette étape. Les dépendances et le modèle conservent leurs licences respectives.
