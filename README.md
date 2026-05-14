# 🎬 Dee Flix

**Dee Flix** est une application web de catalogue cinéma qui utilise l'API [The Movie Database (TMDb)](https://www.themoviedb.org/) pour afficher les films populaires, permettre la recherche et présenter des fiches détaillées avec bande-annonce.

## ✨ Fonctionnalités

- 🎞️ **Hero banner** — Film aléatoire à l'affiche avec backdrop haute résolution
- 🔍 **Recherche en temps réel** — Par titre, avec debounce
- 🎭 **Filtres par genre** — Action, Comédie, Drame, Horreur, Sci-Fi, Romance, Animation
- 📊 **Tri** — Popularité, Mieux notés, Récents, Box-office
- 📄 **Pagination** — Navigation multi-pages
- 🎬 **Modal de détail** — Synopsis, casting, budget, bande-annonce YouTube
- 📱 **Responsive** — Mobile, tablette, desktop

## 🚀 Démarrage rapide

### 1. Obtenir une clé API TMDb (gratuit)

1. Créez un compte sur [themoviedb.org](https://www.themoviedb.org/)
2. Allez dans **Paramètres → API**
3. Demandez une clé API (type "Developer")
4. Copiez la clé **API Key (v3 auth)**

### 2. Ajouter la clé dans le projet

Ouvrez `app.js` et remplacez :
```js
const API_KEY = 'VOTRE_CLE_API_ICI';
```
par votre vraie clé :
```js
const API_KEY = 'abc123def456...';
```

### 3. Ouvrir l'application

Double-cliquez sur `index.html` ou utilisez un serveur local :
```bash
# Avec Python
python -m http.server 8000

# Avec Node.js (npx)
npx serve .
```

## 📁 Structure du projet

```
dee-flix/
├── index.html   → Structure HTML
├── style.css    → Styles (thème sombre, responsive)
├── app.js       → Logique & appels API TMDb
└── README.md    → Ce fichier
```

## 🔧 API utilisée

| Endpoint | Usage |
|----------|-------|
| `/movie/now_playing` | Films pour le hero banner |
| `/discover/movie` | Catalogue avec tri et filtres |
| `/search/movie` | Recherche par titre |
| `/movie/{id}` | Détails d'un film |
| `/movie/{id}/credits` | Casting |
| `/movie/{id}/videos` | Bande-annonces YouTube |

## 🌐 Déploiement sur GitHub Pages

1. Créez un repository sur GitHub
2. Poussez les fichiers :
```bash
git init
git add .
git commit -m "Initial commit — Dee Flix"
git remote add origin https://github.com/VOTRE_USERNAME/dee-flix.git
git push -u origin main
```
3. Dans GitHub → **Settings → Pages** → Source : `main` / `root`
4. Votre app sera disponible sur : `https://VOTRE_USERNAME.github.io/dee-flix`

## 👤 Auteur

Créé dans le cadre du checkpoint GoMyCode — Option Cinéma avec API TMDb.

---

> ⚠️ Ce projet utilise l'API TMDb mais n'est ni approuvé ni certifié par TMDb.
