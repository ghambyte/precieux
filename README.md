# KALIS - Gestion de Stock SaaS

Application web multi-vendeurs de gestion de stock développée pour **Omnitech Africa**.

## Fonctionnalités

- **Multi-vendeurs** : Chaque vendeur crée et gère ses propres boutiques
- **Gestion des produits** : CRUD complet, catégories, suivi des mouvements de stock, alertes stock faible
- **Gestion des clients** : Fiche client, historique d'achats, encours
- **Ventes comptant et à crédit** : Paiement échelonné avec échéancier automatique
- **Recouvrements** : Suivi des impayés, échéances en retard, tableau de bord recouvrement
- **Tableau de bord** : CA jour/semaine/mois, top produits, graphiques, stock valorisé
- **Administration** : Super admin pour gérer les utilisateurs et boutiques
- **Sécurité** : JWT, bcrypt, isolation des données par boutique

## Architecture technique

| Composant | Technologie |
|-----------|-------------|
| Backend | Node.js + Express.js |
| Base de données | MySQL |
| Frontend | React.js |
| Auth | JWT + bcrypt |
| Déploiement | Vercel (frontend) + Railway/Render (backend) |

## Installation

### Prérequis

- Node.js 18+
- MySQL 8+

### Backend

```bash
cd backend
cp .env.example .env    # Configurer les variables
npm install
npm run migrate         # Créer les tables
npm run seed            # Données de démo
npm run dev             # Démarrer le serveur (port 5000)
```

### Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm start               # Démarrer (port 3000)
```

## Comptes de démo

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Super Admin | admin@kalis.com | admin123 |
| Vendeur | demo@kalis.com | demo123 |

## API Endpoints

### Auth
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/profile` - Profil

### Boutiques
- `GET /api/shops` - Liste des boutiques
- `POST /api/shops` - Créer une boutique
- `GET /api/shops/:id/stats` - Statistiques boutique

### Produits
- `GET /api/products?shop_id=` - Liste des produits
- `POST /api/products` - Créer un produit
- `GET /api/products/low-stock?shop_id=` - Stock faible
- `GET /api/products/categories?shop_id=` - Catégories

### Clients
- `GET /api/clients?shop_id=` - Liste des clients
- `POST /api/clients` - Ajouter un client

### Ventes
- `GET /api/sales?shop_id=` - Liste des ventes
- `POST /api/sales/cash` - Vente comptant
- `POST /api/sales/installment` - Vente à crédit

### Paiements
- `POST /api/payments` - Enregistrer un paiement
- `GET /api/payments/overdue?shop_id=` - Échéances en retard
- `GET /api/payments/recovery?shop_id=` - Résumé recouvrement

### Dashboard
- `GET /api/dashboard?shop_id=` - Vue d'ensemble
- `GET /api/dashboard/chart?shop_id=&period=` - Données graphique

### Admin
- `GET /api/admin/users` - Tous les utilisateurs
- `GET /api/admin/shops` - Toutes les boutiques
- `GET /api/admin/stats` - Statistiques globales
