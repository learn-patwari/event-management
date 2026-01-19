# Virtual Event Management Backend (In-Memory)

Backend system for a virtual event management platform with:
- User registration + login (bcrypt password hashing, JWT auth)
- Event scheduling (CRUD) for organizers
- Participant management (attendees can register/unregister)
- Email notification on successful event registration (async via Nodemailer)

## Tech
- Node.js, Express
- In-memory storage (arrays/objects) — data resets on server restart

## Setup

```bash
npm install
npm run dev
```

Server runs on `http://localhost:3000` by default.

### Environment variables (optional)
Create a `.env` file:

```env
PORT=3000
JWT_SECRET=replace_me_with_a_long_random_string
MAIL_FROM=no-reply@event-management.local

# Optional: real SMTP (if omitted, Nodemailer uses an Ethereal test account and prints a preview URL)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
```

## Auth
Most endpoints require:

`Authorization: Bearer <JWT>`

Roles:
- `organizer` can create/update/delete their own events and view participants.
- `attendee` can register/unregister and view their registrations.

## API Endpoints

### Register
`POST /register`

Body:
```json
{ "name": "Alice", "email": "alice@example.com", "password": "secret123", "role": "attendee" }
```

### Login
`POST /login`

Body:
```json
{ "email": "alice@example.com", "password": "secret123" }
```

Response:
```json
{ "token": "...", "user": { "id": "...", "name": "...", "email": "...", "role": "..." } }
```

### Events (authenticated)
- `GET /events` (all users)
- `GET /events/:id` (all users)
- `POST /events` (organizer only)
- `PUT /events/:id` (organizer only, must own event)
- `DELETE /events/:id` (organizer only, must own event)

Create event body:
```json
{ "title": "React Workshop", "date": "2026-01-20", "time": "18:00", "description": "Intro to hooks" }
```

### Event registration (attendee)
- `POST /events/:id/register` registers the authenticated attendee and sends an email.
- `DELETE /events/:id/register` unregisters.
- `GET /me/registrations` lists events the attendee registered for.

### Participants (organizer)
- `GET /events/:id/participants` lists participant info (organizer must own the event).

## Example (curl)

```bash
# 1) Register attendee
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"secret123","role":"attendee"}'

# 2) Login
TOKEN=$(curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123"}' | node -p "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

# 3) List events
curl http://localhost:3000/events -H "Authorization: Bearer $TOKEN"
```

## Notes
- This project intentionally uses in-memory data structures (no database).
- For real email delivery, configure SMTP variables in `.env`.
