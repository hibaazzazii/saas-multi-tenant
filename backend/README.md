# Backend SaaS multi-organisations (P05)

Stack : Node.js, Express 5, MongoDB Atlas (Mongoose), JWT.

## Démarrage
```bash
npm install
# .env : MONGO_URI, JWT_SECRET (voir .env.example)
npm run seed     # 3 organisations fictives (mot de passe : Password123!)
npm run dev      # http://localhost:5000
npm test         # tests d'isolation inter-organisations
```

## Isolation des données
1. `authenticate` vérifie le JWT puis **recharge l'utilisateur en base**.
2. Il fixe `req.organizationId` à partir de l'utilisateur, jamais du client.
3. Toutes les requêtes Mongo filtrent sur `{ organizationId: req.organizationId }`.
4. Un document d'une autre organisation répond **404** (pas 403) pour ne pas révéler son existence.
5. Les index `{ organizationId, email }` (User) et `{ organizationId, createdAt }` (Ticket) soutiennent ces filtres.

## Rôles
- `admin` : gère les utilisateurs, modifie son organisation, gère tous les tickets de l'organisation.
- `user` : crée des tickets, modifie/supprime uniquement les siens.

## Endpoints
| Méthode | Route | Accès |
|---|---|---|
| POST | /api/auth/register-organization | public |
| POST | /api/auth/login | public (`organizationEmail` optionnel si l'email existe dans plusieurs organisations) |
| GET | /api/auth/me | connecté |
| GET / PUT | /api/organization | connecté / admin |
| GET, POST | /api/users | admin |
| GET, PUT, DELETE | /api/users/:id | admin |
| GET, POST | /api/tickets (`?status=&priority=&page=&limit=`) | connecté |
| GET, PUT, DELETE | /api/tickets/:id | connecté (PUT/DELETE : admin ou auteur) |
| GET | /api/stats | connecté |

Authentification : en-tête `Authorization: Bearer <token>`.
