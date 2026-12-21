# Margalla Table: Menu and Allergen Manager (MERN)

Assignment 3, Web Engineering: a full-stack MERN version of the Margalla Table menu and allergen manager.

| | |
|---|---|
| Course | Web Engineering |
| Instructor | Dr Muhammad Khurram Shehzad |
| Author | Manahil Faran (CMS 511190) |
| Assigned idea | #27, Restaurant Menu and Allergy Guide |
| Instructor rule | Menu management, ingredient/allergen filters, cross-contact notes, update timestamps. Not presented as medical advice. |
| Tech | React (Vite), Express, MongoDB (Mongoose), JWT, bcrypt, Jest + Supertest |
| Live app | https://margalla-table.onrender.com |

> **Not medical advice.** The app only shows what staff have entered. Confirm with the chef before telling a guest a dish is safe. All dishes and accounts are sample data.

## Project stages

This repository contains Assignment 3 only. The earlier stages are in their own repositories:

| Stage | Description | Repository |
|---|---|---|
| Assignment 1 | HTML, CSS and JavaScript (localStorage) | https://github.com/manahilfaran/Restaurant-Menu-And-Allergy-Guide.git |
| Assignment 2 | PHP + SQLite, sessions and CSRF | https://github.com/manahilfaran/Margalla-Table-Assignment-2 |
| Assignment 3 | MERN (this repository) | https://github.com/manahilfaran/Margalla-Table-Assignment-3 |

## What the app does

Restaurant staff log in to keep every dish's allergen information accurate, and answer guest allergy questions quickly.

- **Menu management:** add, edit, delete and "mark reviewed" for dishes (name, price, category, allergens, traces, ingredients, cross-contact note).
- **Search and filters:** search by dish or ingredient; filter by category, "contains" allergen, "free from" allergen and "needs review"; sort by name, price or review date. Searching, filtering and sorting run on the server.
- **Summary view:** overview cards (dishes on the menu, dishes needing review, dishes with cross-contact notes, allergen-free dishes) from `GET /api/dishes/summary`.
- **Guest allergy lookup:** tick what a guest avoids to sort dishes into *Can offer*, *Ask the chef first (traces)* and *Do not offer*.
- **Needs review:** a dish not reviewed for more than 30 days is flagged.
- **CSV export** of the menu.
- **Responsive interface** with loading, empty, success and error states, and dark mode.

### New in Assignment 3

- **Role-aware access** (manager and chef, see below).
- **Activity log (new feature):** every create, edit, review and delete is recorded with who did it, when, and what changed. Managers can read it on the *Activity log* page. This delivers the "history of who changed which dish and when" planned in the Assignment 1 design note.

## Roles

| Action | Manager | Chef |
|---|---|---|
| View, search, filter, guest lookup | Yes | Yes |
| Add a dish | Yes | Yes |
| Edit a dish / mark it reviewed | Any dish | Any dish |
| Delete a dish | Any dish | Only dishes they created |
| View the activity log | Yes | No (403) |

New accounts created from the login page are always **chef**. The role is never read from the request, and managers exist only through the seed script. The rules are enforced by the API; the React app only hides buttons it knows will be refused.

## Setup and run

### Requirements

- Node.js 18 or newer
- A MongoDB database: either [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier) or MongoDB Community Server on your PC

### 1. Clone and install

```
git clone https://github.com/manahilfaran/Margalla-Table-Assignment-3.git
cd Margalla-Table-Assignment-3

cd server
npm install
cd ../client
npm install
cd ..
```

### 2. Configure the server

```
cd server
copy .env.example .env        (macOS/Linux: cp .env.example .env)
```

Open `server/.env` and fill in your own values:

| Variable | Meaning |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | Your MongoDB connection string, ending in the database name, for example `mongodb://127.0.0.1:27017/margalla_table` |
| `JWT_SECRET` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_ORIGIN` | Address of the client (default `http://localhost:5173`) |

`.env` is listed in `.gitignore` and is never committed. Only `.env.example` (with no real values) is in the repository.

### 3. Seed the database

```
npm run seed
```

This creates 3 demo users and 8 dishes and prints `Seeded 3 users and 8 dishes.` Running it again resets the data.

### 4. Run the API and the client (two terminals)

```
cd server
npm run dev          # API on http://localhost:5000
```

```
cd client
npm run dev          # app on http://localhost:5173
```

Open http://localhost:5173. In development the client forwards `/api` requests to the API, so no CORS setup is needed.

### Demo accounts

These accounts are made up and created only by the seed script.

| Username | Password | Role |
|---|---|---|
| manager | Manager#2026 | manager |
| chef | Chef#2026 | chef |
| chef2 | Chef2#2026 | chef |

## Deployment

Both parts are hosted on Render.

| Part | Render service type | Environment variables |
|---|---|---|
| Client (React) | Static Site | `VITE_API_URL` (API address ending in `/api`) |
| API (Express) | Web Service | `CLIENT_ORIGIN` (client address), `MONGO_URI`, `JWT_SECRET` |

## REST API

Base URL `http://localhost:5000/api`. Protected routes need `Authorization: Bearer <token>` (returned by login or register). Errors are always `{ "error": "message" }`. The same table is in [`server/API.md`](server/API.md).

| Method | Endpoint | Who | Purpose | Success | Errors |
|---|---|---|---|---|---|
| GET | /health | anyone | Check the API is up | 200 | |
| POST | /auth/register | anyone | Create a chef account | 201 | 409, 422 |
| POST | /auth/login | anyone | Log in, returns token and user | 200 | 400, 401 |
| GET | /auth/me | logged in | Current user | 200 | 401 |
| GET | /dishes | logged in | List dishes. Query: `q`, `cat`, `allergen`, `avoid`, `needsReview=true`, `sort` | 200 | 400, 401 |
| GET | /dishes/summary | logged in | Counts for the overview cards | 200 | 401 |
| GET | /dishes/:id | logged in | One dish | 200 | 400, 401, 404 |
| POST | /dishes | manager, chef | Create a dish | 201 | 401, 409, 422 |
| PUT | /dishes/:id | manager, chef | Update a dish | 200 | 400, 401, 404, 409, 422 |
| PATCH | /dishes/:id/review | manager, chef | Mark a dish as reviewed | 200 | 400, 401, 404 |
| DELETE | /dishes/:id | manager (any), chef (own) | Delete a dish | 200 | 400, 401, 403, 404 |
| GET | /activity | manager | Activity log | 200 | 400, 401, 403 |

Status codes: 400 bad id or JSON, 401 not logged in, 403 not allowed for this role, 404 not found, 409 duplicate, 422 validation failed.

## PHP data model to MongoDB mapping

| Assignment 2 (PHP + SQLite) | Assignment 3 (MongoDB + Mongoose) |
|---|---|
| `users` table | `users` collection: `username` (unique), `passwordHash`, `role` (new), timestamps |
| `dishes` table | `dishes` collection: `owner` (ObjectId reference to `users`), `name`, `price`, `cat`, `allergens`, `traces`, `ingredients`, `note`, `lastReviewedAt`, timestamps |
| `allergens`, `traces`, `ingredients` stored as JSON text | Native arrays of strings |
| `INTEGER PRIMARY KEY AUTOINCREMENT` | `_id` ObjectId (returned to the client as `id`) |
| `user_id` foreign key | `owner` ObjectId reference |
| `CHECK (price BETWEEN 1 AND 10000)` | Mongoose `min` / `max` plus a whole-number validator, and the same rule in `validateDish.js` |
| `UNIQUE (user_id, name)` | Unique index on `name` with case-insensitive collation. The menu is now shared between staff, so a dish name is unique across the whole menu. |
| `updated` timestamp | `updatedAt` (automatic) and `lastReviewedAt` (set on edit and "mark reviewed") |
| `password_hash` from `password_hash()` | `passwordHash` from bcrypt |
| PHP session + CSRF token | JWT in the `Authorization` header (no cookie, so no CSRF risk) |
| `WHERE id = :id AND user_id = :uid` (ownership) | Role and ownership checks in the route (`owner` compared with the logged-in user) |
| (none) | New `auditlogs` collection: `dish`, `dishName`, `action`, `user`, `username`, `summary`, `at` |

`ON DELETE CASCADE` from the SQL schema is not needed: the app has no way to delete a user.

## Security and configuration

- Passwords are hashed with bcrypt and never returned by the API.
- Login returns the same message for a wrong username and a wrong password.
- JWTs are signed with `JWT_SECRET` from the environment and expire after 8 hours. The user is looked up on every request, so a deleted user or changed role takes effect immediately.
- Every rule (name length, whole-number price from 1 to 10000, fixed category and allergen lists, at least one ingredient, note length, unique dish name) is validated on the server, and Mongoose repeats the main rules at the database layer. Browser checks are only a convenience.
- Search text is escaped before it is used in a database query.
- `helmet` sets security headers, and CORS only allows `CLIENT_ORIGIN`.
- No secrets in Git: `.env` is ignored, and the demo accounts are fake.

## Tests

```
cd server
npm test
```

27 automated tests (Jest + Supertest, using a temporary in-memory MongoDB that is downloaded on the first run). They cover:

- **Normal operations:** login, register, create, update, mark reviewed, delete, search, filters, summary, activity log.
- **Unauthorized and invalid operations:** wrong password (401), no token (401), invalid token (401), chef reading the activity log (403), chef deleting someone else's dish (403), missing ingredients (422), bad price (422), unknown allergen (422), duplicate dish name (409), duplicate username (409), invalid id (400), unknown id (404), and attempts to register as a manager.

![Tests passed](screenshots/tests-passed.png)

## Screenshots

| | |
|---|---|
| Login | ![Login](screenshots/login.png) |
| Menu and overview | ![Menu](screenshots/menu.png) |
| Guest allergy lookup | ![Lookup](screenshots/lookup.png) |
| Add or edit dish | ![Form](screenshots/dish-form.png) |
| Activity log (manager) | ![Activity](screenshots/activity.png) |
| Chef blocked from the activity log | ![Managers only](screenshots/managers-only.png) |
| Validation error (duplicate dish) | ![Error](screenshots/error.png) |
| Mobile layout | ![Mobile](screenshots/mobile.png) |

## Project structure

```
server/
  src/
    app.js            Express app, routes and error handler
    server.js         Connects to MongoDB and starts the API
    config.js         Reads environment variables
    seed.js           Demo users and dishes
    models/           User, Dish, AuditLog (Mongoose)
    routes/           auth, dishes, activity
    middleware/       requireAuth, requireRole
    utils/            validateDish, audit log helpers, HttpError
  tests/api.test.js
client/
  src/
    api.js            All requests to the API
    context/          AuthContext (login state)
    components/       Layout, ProtectedRoute, DishTable, DishForm, GuestLookup, StatsCards, AllergenChips
    pages/            LoginPage, MenuPage, ActivityPage
```

## Known limitations

- The guest lookup uses the data staff entered and is not medical advice.
- Chefs can edit any dish, by design, so allergen information stays current.
- The app is hosted on Render's free tier, so the first request after a quiet period may be slow.

## AI disclosure

I used Claude for some explanations and some help.

## Reused work

- The visual design, stylesheet, allergen rules and guest lookup logic come from my own Assignment 1 and 2.
- Login background photo: Vecteezy (vecteezy.com), used under the Vecteezy free licence.
- Libraries: React, React Router, Vite, Express, Mongoose, bcryptjs, jsonwebtoken, helmet, cors, dotenv, Jest, Supertest, mongodb-memory-server.
- Fonts: system fonts only.

**Privacy:** No credentials, API keys or private data are in this repository. The demo accounts are fake and exist only in the seed script.