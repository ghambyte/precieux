# Diayko API

Marketplace de vêtements et accessoires de seconde main au Sénégal.

## Stack technique

- **Backend**: Node.js + Express
- **Base de données**: PostgreSQL (via Knex.js)
- **Temps réel**: Socket.io
- **Stockage images**: Firebase Storage (local en dev)
- **Auth**: JWT + OTP par téléphone

## Installation

```bash
npm install
cp .env.example .env
# Modifier les variables dans .env

# Créer la base de données PostgreSQL
createdb diayko

# Lancer les migrations
npm run migrate

# Démarrer en dev
npm run dev
```

## Scripts

| Commande | Description |
|---|---|
| `npm start` | Démarrer en production |
| `npm run dev` | Démarrer avec rechargement auto |
| `npm test` | Lancer les tests |
| `npm run migrate` | Appliquer les migrations |
| `npm run migrate:rollback` | Annuler la dernière migration |

## API Endpoints

### Authentification
| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/request-otp` | Demander un code OTP |
| POST | `/api/auth/verify-otp` | Vérifier le code OTP |

### Utilisateurs
| Méthode | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/users/me` | Oui | Mon profil |
| PUT | `/api/users/me` | Oui | Modifier mon profil |
| GET | `/api/users/:id` | Non | Profil public |
| GET | `/api/users/:id/articles` | Non | Articles d'un vendeur |
| POST | `/api/users/:id/rate` | Oui | Noter un utilisateur |

### Articles
| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/articles` | Oui | Publier un article |
| GET | `/api/articles/:id` | Non | Détail article |
| PUT | `/api/articles/:id` | Oui | Modifier un article |
| DELETE | `/api/articles/:id` | Oui | Supprimer un article |
| POST | `/api/articles/:id/photos` | Oui | Ajouter des photos |

### Feed
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/feed` | Liste d'articles (filtres: category_id, city, quartier, min_price, max_price, condition, sort) |
| GET | `/api/feed/search?q=` | Recherche d'articles |
| GET | `/api/feed/categories` | Liste des catégories |

### Messagerie
| Méthode | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/conversations` | Oui | Mes conversations |
| POST | `/api/conversations` | Oui | Démarrer une conversation |
| GET | `/api/conversations/:id/messages` | Oui | Messages d'une conversation |
| POST | `/api/conversations/:id/messages` | Oui | Envoyer un message |

### Favoris
| Méthode | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/favorites` | Oui | Mes favoris |
| POST | `/api/favorites/:articleId` | Oui | Ajouter en favori |
| DELETE | `/api/favorites/:articleId` | Oui | Retirer des favoris |

### Réservations
| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/reservations` | Oui | Réserver un article |
| PUT | `/api/reservations/:id/confirm` | Oui | Confirmer (vendeur) |
| PUT | `/api/reservations/:id/cancel` | Oui | Annuler |
| PUT | `/api/reservations/:id/complete` | Oui | Finaliser la vente |
| GET | `/api/reservations?role=buyer|seller` | Oui | Mes réservations |

### Signalements
| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/reports` | Oui | Signaler un utilisateur/article |

### Points (Gamification)
| Méthode | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/points` | Oui | Mon solde de points |
| GET | `/api/points/history` | Oui | Historique des points |
| POST | `/api/points/boost/:articleId` | Oui | Booster un article (20 pts) |

### Administration
| Méthode | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | Admin | Statistiques plateforme |
| GET | `/api/admin/users` | Admin | Liste utilisateurs |
| PUT | `/api/admin/users/:id/ban` | Admin | Bannir un utilisateur |
| PUT | `/api/admin/users/:id/unban` | Admin | Débannir |
| GET | `/api/admin/articles` | Admin | Liste articles |
| DELETE | `/api/admin/articles/:id` | Admin | Supprimer un article |
| GET | `/api/admin/reports` | Admin | Liste signalements |
| PUT | `/api/admin/reports/:id` | Admin | Traiter un signalement |

## Temps réel (Socket.io)

Événements supportés :
- `join` : Connexion avec userId
- `send_message` : Envoyer un message en temps réel
- `new_message` : Recevoir un nouveau message
- `typing` / `user_typing` : Indicateur de frappe

## Système de points

| Action | Points |
|---|---|
| Inscription | +10 |
| Publication d'article | +5 |
| Vente finalisée | +10 |
| Booster un article | -20 |
