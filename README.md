# The Sopra Challenge

> Application web de jeu de plateau multijoueur — React (Vite) + Node.js + Socket.io + MySQL

---

## Table des matières

1. [Présentation](#présentation)
2. [Prérequis](#prérequis)
3. [Installation](#installation)
4. [Configuration de la base de données](#configuration-de-la-base-de-données)
5. [Sécurité — Chiffrement des mots de passe](#sécurité--chiffrement-des-mots-de-passe)
6. [Gestion des managers](#gestion-des-managers)
7. [Lancer l'application](#lancer-lapplication)
8. [Routes API](#routes-api)
9. [Événements Socket.io](#événements-socketio)
10. [Dépendances principales](#dépendances-principales)
11. [Problèmes courants](#problèmes-courants)
12. [Bonnes pratiques de sécurité](#bonnes-pratiques-de-sécurité)

---

## Présentation

**The Sopra Challenge** est une application web de jeu de plateau multijoueur. Des équipes animées par un manager s'affrontent sur un plateau de cases thématiques, chaque case déclenchant une question.

L'application ne dispose pas de système d'inscription publique : les managers sont créés directement en base de données par l'administrateur.

**Stack technique :**
- **Frontend** : React 18 + Vite
- **Backend** : Node.js + Express + Socket.io
- **Base de données** : MySQL 8

---

## Prérequis

- Node.js v18 ou supérieur
- npm v9 ou supérieur
- MySQL 8.x
- Git

```bash
node --version
npm --version
mysql --version
```

---

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/IchrakBenYahia/The-Sopra-Challenge.git
cd sopra-challenge
```

### 2. Installer les dépendances Backend

```bash
cd backend
npm install
```

### 3. Installer les dépendances Frontend

```bash
cd ../frontend
npm install
```

---

## Configuration de la base de données

### Créer la base de données

```sql
CREATE DATABASE sopra_challenge;
USE sopra_challenge;
-- Importer le schéma SQL fourni
source chemin/vers/schema.sql;
```

### Configurer la connexion dans le backend

Dans `backend/index.js`, modifier les paramètres :

```js
const db = mysql.createConnection({
  host:     'localhost',
  user:     'root',       // votre utilisateur MySQL
  password: 'root',       // votre mot de passe MySQL
  database: 'sopra_challenge'
});
```

---

## Sécurité — Chiffrement des mots de passe

Les mots de passe des managers sont stockés sous forme de **hash bcrypt**. Ils ne doivent **jamais** être stockés en clair.

### Première utilisation — Hasher les mots de passe existants

Si des managers ont été créés directement en base avec un mot de passe en clair, il faut les hasher une seule fois.

**Étape 1 — Démarrer le backend**

```bash
cd backend
node index.js
# Vous devez voir :
# Connecté à MySQL !
# Serveur lancé sur http://localhost:3001
```

**Étape 2 — Appeler la route de hashage (une seule fois)**

Sous Windows PowerShell :
```powershell
Invoke-WebRequest -Uri "http://localhost:3001/manager/hash-passwords" -Method POST -UseBasicParsing
```

Sous CMD / Linux / macOS :
```bash
curl -X POST http://localhost:3001/manager/hash-passwords
```

**Réponse attendue :**
```json
{
  "message": "Mots de passe hashés avec succès.",
  "results": [
    { "id": 1, "status": "hashed" },
    { "id": 2, "status": "hashed" }
  ]
}
```

> Si un mot de passe commence déjà par `$2b$`, il est automatiquement ignoré — pas de double hashage.

> **Cette route doit être supprimée ou protégée après utilisation.**

---

## Gestion des managers

L'application ne dispose pas de formulaire de création de compte. Les managers sont gérés via des scripts Node.js à exécuter en local.

### Créer un nouveau manager

Exécuter le script `create-manager.js` dans le dossier `backend/` apres le changement de l'indentifiant et du mot de passe :

```bash
node create-manager.js
# Manager "nouveau_manager" créé avec id : 3
```
---

## Lancer l'application

### Démarrer le backend

```bash
cd backend
node index.js

# Mode développement (rechargement automatique) :
npx nodemon index.js
```

Le serveur écoute sur `http://localhost:3001`

### Démarrer le frontend

```bash
cd frontend
npm run dev -- --host
```

L'application est accessible sur `http://localhost:5173`

---

## Routes API

| Méthode | Route | Description |
|---------|-------|-------------|
| `POST` | `/manager/login` | Connexion animateur (vérifie le mdp bcrypt) |
| `POST` | `/manager/hash-passwords` | Hasher tous les mdp en clair (usage unique) |
| `GET` | `/contexte` | Liste tous les contextes de partie |
| `POST` | `/contexte` | Créer un nouveau contexte |
| `GET` | `/contexte/:id` | Récupérer un contexte par ID |
| `GET` | `/questions/random` | Question aléatoire (avec filtres) |
| `GET` | `/questions/types` | Types de questions disponibles |
| `POST` | `/questions/posee` | Enregistrer une question posée |
| `GET` | `/cartes/case/:num` | Carte associée à une case du plateau |
| `GET` | `/cartes/random` | Carte aléatoire |
| `GET` | `/cartes/:id` | Carte par ID |

---

## Événements Socket.io

| Événement | Description |
|-----------|-------------|
| `create_room` | Crée une salle de jeu |
| `join_room` | Un joueur rejoint une salle avec pseudo et couleur de pion |
| `start_game` | Lance la partie (hôte uniquement) |
| `move_player` | Déplace un pion sur le plateau |
| `update_score` | Met à jour le score d'un joueur |
| `open_question_for_player` | Ouvre une question pour un joueur spécifique |
| `question_selected` | Diffuse la question sélectionnée à tous |
| `level_selected` | Diffuse le niveau choisi à tous |
| `player_choice_made` | Diffuse le choix de réponse du joueur actif |
| `toggle_pause` | Met en pause / reprend la partie |
| `end_game` | Termine la partie manuellement |
| `cancel_game` | Annule la partie avant le lancement |

---

## Dépendances principales

### Backend
| Package | Rôle |
|---------|------|
| `express` | Framework HTTP |
| `socket.io` | Communication temps réel |
| `mysql2` | Connecteur MySQL |
| `bcrypt` | Chiffrement des mots de passe |
| `cors` | Gestion des origines cross-domain |
| `nodemon` | Rechargement automatique en développement |

### Frontend
| Package | Rôle |
|---------|------|
| `react` + `vite` | Framework UI + bundler |
| `socket.io-client` | Client Socket.io |

---

## Problèmes courants

### "Identifiant ou mot de passe incorrect"

1. Vérifier que le backend est démarré (`node index.js`)
2. Si les mots de passe sont en clair en BDD → appeler `/manager/hash-passwords` une fois
3. Vérifier l'identifiant exact dans la table `manager` (sensible à la casse)

---

### Erreur de connexion à MySQL

1. Vérifier que MySQL est démarré
2. Vérifier les identifiants dans `backend/index.js`
3. Vérifier que la base `sopra_challenge` existe

---

### Port 3001 déjà utilisé

```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Linux / macOS
lsof -i :3001
kill -9 <PID>
```

---

### `curl` ne fonctionne pas sous PowerShell

Sous PowerShell, `curl` est un alias de `Invoke-WebRequest`. Utiliser :

```powershell
Invoke-WebRequest -Uri "http://localhost:3001/manager/hash-passwords" -Method POST -UseBasicParsing
```