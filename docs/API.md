# DevDesk API

Base URL: `http://localhost:4000/api`

All successful responses:

```json
{ "success": true, "data": {}, "message": "Operation successful" }
```

Errors:

```json
{ "success": false, "error": { "code": "RESOURCE_NOT_FOUND", "message": "..." } }
```

## Auth
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `GET /auth/me`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `POST /auth/verify-email`
- `POST /auth/onboarding`

## Core modules
- `/notes` `/snippets` `/projects` `/tasks` `/dsa` `/bookmarks` `/calendar`
- `/github` `/ai` `/dashboard` `/search` `/analytics` `/notifications`
- `/roadmaps` `/profile` `/achievements` `/activity` `/files` `/admin` `/health`
