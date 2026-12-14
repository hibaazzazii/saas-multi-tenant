# Frontend — SaaS multi-organisations (P05)

React 18 + Vite + React Router. Aucune librairie UI : CSS maison.

## Lancer
```bash
npm install
npm run dev          # http://localhost:5173
```
Le backend doit tourner sur http://localhost:5000 (modifiable dans `.env` : `VITE_API_URL`).

## Pages
| Route | Accès | API utilisée |
|---|---|---|
| /login | public | POST /auth/login, /auth/register-organization |
| / (tableau de bord) | connecté | GET /stats |
| /tickets | connecté | GET/POST/PUT/DELETE /tickets |
| /users | admin | GET/POST/PUT/DELETE /users |
| /organization | connecté (modif. admin) | GET/PUT /organization |

## Isolation côté client
- Le frontend n'envoie **jamais** d'`organizationId` : seul le token JWT identifie l'organisation.
- Chaque organisation a sa couleur d'interface (dérivée de son nom), ce qui rend le changement de contexte visible pendant la démo.
- Les boutons Modifier/Supprimer n'apparaissent que si l'utilisateur est admin ou auteur du ticket (le serveur reste l'autorité : il renvoie 403/404 sinon).

## Démo (après `npm run seed -- --force` côté backend)
Mot de passe : `Password123!` — ali@a.com (admin A), sara@a.com (user A), youssef@b.com (admin B), amine@c.com (admin C)…
Des boutons de pré-remplissage sont présents sur la page de connexion.
