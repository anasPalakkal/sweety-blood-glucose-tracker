# Sweety – Blood Glucose Tracker

Sweety is a small web app for logging blood glucose readings. You can save up to four readings a day (fasting, after breakfast, after lunch and after dinner), and the dashboard turns them into a daily report, a month-to-date report and a report for the whole previous month.

I built it for the Kenpath Junior Full Stack Developer assignment. It only records and summarizes readings. It gives no medical advice.

## What it does

- Register and log in. Passwords are hashed with bcrypt, and the session is a JWT stored in an HTTP-only cookie.
- Add, view, edit and delete readings. Each reading has a date, a time slot and a value in mg/dl.
- Validation on both the frontend and the backend. The database also enforces one reading per user, date and slot, so the backend rules can't be bypassed.
- Three reports, each with the highest, lowest and average reading (one decimal) and the number of readings. A period with no readings shows a friendly message.
- Every reading and report belongs to the signed-in user. Nobody can read or change someone else's data, even with the id.

## Bonus tasks

Done:

- A line chart of the month's readings, one line per time slot (Recharts).
- Pagination on `GET /api/readings` with `page` and `limit`. The endpoint works and is tested, but the dashboard doesn't use it, because it only ever shows one day (at most four readings).

Not done: Docker Compose, Redis caching, the BullMQ reminder job, the doctor role, frontend tests and a landing page. I list what I'd do first in the notes at the bottom.

## Tech stack

- **Frontend:** React, Vite, React Router, Axios, Recharts, plain CSS
- **Backend:** Node.js, Express, Prisma, PostgreSQL, Zod, bcryptjs, jsonwebtoken
- **Tests:** Vitest and Supertest

## Project structure

```
sweety-blood-glucose-tracker/
├── backend/
│   ├── prisma/          schema, migrations and the seed script
│   ├── src/
│   │   ├── config/      reads and checks the environment variables
│   │   ├── controllers/ HTTP handling only
│   │   ├── services/    business rules and database queries
│   │   ├── schemas/     Zod validation for requests
│   │   ├── middleware/  authenticate, validate, error handler
│   │   ├── routes/
│   │   └── utils/       date and slot helpers
│   └── tests/
├── docs/
│   └── screenshots/
└── frontend/
    └── src/
        ├── api/         the Axios client
        ├── components/
        ├── context/     login state
        ├── hooks/       loads the report for a date
        ├── pages/       Login, Register, Dashboard
        ├── styles/
        └── utils/
```

## Getting started

### Prerequisites

- Node.js 22 and npm (I used 22.15)
- PostgreSQL with the `psql` command available (I used 18)
- Git

### Install

```bash
git clone https://github.com/anasPalakkal/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker

cd backend
npm install

cd ../frontend
npm install
```

### Environment variables

The backend and the frontend each have their own `.env` file, placed next to that app's `package.json`. Copy the example files and edit the copies. The real `.env` files are git-ignored, so don't commit them.

```bash
# in backend/
cp .env.example .env

# in frontend/
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

| File | Variable | What it is |
|---|---|---|
| `backend/.env` | `DATABASE_URL` | Connection string for the app's database |
| | `TEST_DATABASE_URL` | A second database used only by the tests. Its name must end in `_test` |
| | `JWT_SECRET` | Secret used to sign sessions, at least 32 characters |
| | `PORT` | API port, 3000 by default |
| | `NODE_ENV` | `development`, `test` or `production` |
| | `CLIENT_URL` | The frontend address that CORS allows, `http://localhost:5173` locally |
| `frontend/.env` | `VITE_API_URL` | API base URL, `http://localhost:3000/api` locally |

Put your own PostgreSQL password into both connection strings. If the password has special characters (like `@` or `#`), URL-encode them.

To generate a `JWT_SECRET`:

```bash
node -p "require('node:crypto').randomBytes(48).toString('hex')"
```

### Database

Create the database for the app, plus a second one if you want to run the tests:

```bash
psql -U postgres -h localhost -c "CREATE DATABASE sweety;"
psql -U postgres -h localhost -c "CREATE DATABASE sweety_test;"
```

Then, from `backend/`, apply the migrations:

```bash
npx prisma migrate deploy
```

While developing, `npx prisma migrate dev` does the same and also creates new migrations when the schema changes.

### Seed the demo data

From `backend/`:

```bash
npm run seed
```

This creates the demo user and fills in sample readings from the first day of last month up to today, so all three reports have something to show. Today only gets the morning and after-breakfast readings, so you can add the others yourself and see the validation. You can run it as many times as you like. It won't create duplicates (it just resets the demo password), and it refuses to run if `NODE_ENV` is `production`.

### Run it

Use two terminals.

```bash
# in backend/  (http://localhost:3000)
npm run dev

# in frontend/ (http://localhost:5173)
npm run dev
```

Open http://localhost:5173. The frontend is set to fail instead of switching ports if 5173 is busy, because the backend only allows that exact address.

## Demo account

For local testing only. It exists after you run `npm run seed`.

| Email | Password |
|---|---|
| `demo@example.com` | `Demo@1234` |

## Tests

From `backend/`:

```bash
npm test
```

You need `TEST_DATABASE_URL` set and the `sweety_test` database created. The tests apply any pending migrations to that database and clear its tables before every test, so the setup refuses to start unless the database name ends in `_test`. Your normal database is never touched.

There are about 80 tests. They cover registration and login, every reading validation rule, who can see whose data, editing and deleting, pagination, and the report date ranges and rounding. I tested the frontend by hand and didn't write automated tests for it.

## API overview

Successful responses look like `{ "data": ... }`. Errors look like `{ "error": { "message": "...", "fields": { ... } } }`, where `fields` has a message per input for validation errors. Everything except register, login and the health check needs the session cookie.

| Method | Path | What it does |
|---|---|---|
| POST | `/api/auth/register` | Create an account and log in (sets the session cookie) |
| POST | `/api/auth/login` | Log in and set the session cookie |
| POST | `/api/auth/logout` | Clear the cookie |
| GET | `/api/auth/me` | The current user |
| POST | `/api/readings` | Create a reading |
| GET | `/api/readings` | List readings. Optional `date`, `page` (default 1) and `limit` (default 20, max 100) |
| GET | `/api/readings/:id` | One reading |
| PATCH | `/api/readings/:id` | Edit a reading |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports?date=YYYY-MM-DD` | The daily, month-to-date and previous-month reports |
| GET | `/api/health` | Health check |

## Screenshots

These were taken with the demo account after running the seed script.

### Login and registration

![Login page](docs/screenshots/login.png)

![Register page](docs/screenshots/register.png)

### Dashboard

The dashboard has the form for adding a reading, the readings for the selected day, and the daily, month-to-date and previous-month reports.

![Dashboard](docs/screenshots/dashboard.png)

Further down is the line chart of the month's readings, with one line for each time slot.

![Monthly chart](docs/screenshots/chart.png)

### Deleting a reading

Deleting asks for confirmation first.

![Delete confirmation](docs/screenshots/delete.png)

### On a phone

<img src="docs/screenshots/dashboard-mobile.png" alt="Dashboard on a phone-sized screen" width="320">

## Notes

### Choices I made where the brief was open

- "Today" is the date on the server. If the browser is in a different time zone you could run into an odd case around midnight, and I didn't try to solve that.
- Reading dates must be between 1 January 2000 and today. Report dates can be in the future, and they just come back empty.
- Values must be whole numbers from 40 to 600. An empty field is never treated as zero.
- When a day already has four readings, you get the "only 4 readings per day" message. Before that, a taken slot gets the "already have a ... reading" message. With only four slots, a fifth reading is always a duplicate too, so I check the day count first, otherwise that message could never appear.
- If you open someone else's reading you get a 404, not a 403, so the app never confirms the reading exists.
- Month-to-date runs from the 1st of the selected month to the selected date, inclusive. The previous-month report is always the whole previous calendar month. I do all date maths on plain dates (year, month, day) so time zones can't shift a day.
- Averages are rounded half up to one decimal. I do the rounding with integer maths because floating-point rounding can get values like 121.25 wrong.
- I used Prisma 6 instead of the newest version. Prisma 7 generates its client in TypeScript, and I didn't want to add a build step to a plain JavaScript project just for that.
- The session cookie is `SameSite=Lax` in development. In production it switches to `SameSite=None; Secure`, which fits a frontend and backend on different domains. If both are served from one domain, `Lax` is the better setting.

### Known limitations

- Login has no rate limiting, and there is no password reset or email verification.
- In a cross-site production setup, with `SameSite=None`, CSRF protection needs a proper review. I haven't added it.
- `npm audit` shows 4 high findings in the backend. They all come from the Prisma 6 command-line tool, which is a dev dependency and not part of the running API. Moving to Prisma 7 would clear them.
- Pagination is API-only. There's no reading history page.
- The chart library makes the frontend bundle noticeably bigger. I didn't split it out.
- No automated frontend tests.

### With more time

- Rate limiting on login, and a look at CSRF protection.
- Frontend tests with React Testing Library, mainly for the reading form.
- A Docker Compose file for PostgreSQL, so setup is one command.
- A simple landing page for logged-out visitors.
- A reading history page that uses the pagination, and loading the chart only when it's needed.
- Redis caching for the reports, cleared when a reading changes. At this data size the queries are cheap, so I'd measure before adding it.
- A doctor role that can see assigned patients' reports. It needs a schema change and careful access rules, so I left it out.