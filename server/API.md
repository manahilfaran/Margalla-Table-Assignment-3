# Margalla Table API

Base URL: `http://localhost:5000/api`. All bodies are JSON. Protected routes need the header
`Authorization: Bearer <token>` (the token comes from login or register).

| Method | Endpoint | Who | Purpose | Success | Errors |
|---|---|---|---|---|---|
| GET | /health | anyone | Check the API is up | 200 | |
| POST | /auth/register | anyone | Create a chef account | 201 | 409, 422 |
| POST | /auth/login | anyone | Log in, returns token + user | 200 | 400, 401 |
| GET | /auth/me | logged in | Current user | 200 | 401 |
| GET | /dishes | logged in | List dishes. Query: `q`, `cat`, `allergen`, `avoid` (comma list), `needsReview=true`, `sort=name\|price\|price_desc\|updated\|oldest` | 200 | 400, 401 |
| GET | /dishes/summary | logged in | Counts for the overview cards | 200 | 401 |
| GET | /dishes/:id | logged in | One dish | 200 | 400, 401, 404 |
| POST | /dishes | manager, chef | Create a dish | 201 | 401, 409, 422 |
| PUT | /dishes/:id | manager, chef | Update a dish (also refreshes review date) | 200 | 400, 401, 404, 409, 422 |
| PATCH | /dishes/:id/review | manager, chef | Mark a dish as reviewed | 200 | 400, 401, 404 |
| DELETE | /dishes/:id | manager (any), chef (own only) | Delete a dish | 200 | 400, 401, 403, 404 |
| GET | /activity | manager only | Audit log. Query: `dish`, `limit` | 200 | 400, 401, 403 |

Errors are always `{ "error": "message" }`.
