# Advanced Task Manager & Team Collaboration

University assignment — a task manager with categories, built with plain HTML/CSS/JavaScript
and the Supabase REST API (no backend, no build step).

- **Student ID:** 72348
- **Live app:** https://venya72348.github.io/vistula-task-manager-extended/
- **Statistics page:** `statistics.html` (added by my partner via Pull Request)

## Features

- Tasks: list, create, edit, mark as completed / incomplete, delete
- Categories: list, create; choose a category when creating a task, change it when editing
- The category name is shown next to every task
- Filters by category and by status, which can be combined (e.g. *Incomplete* + *University*)
- Status / error message area
- All data is stored in Supabase (PostgreSQL)

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page structure (forms, filters, lists) |
| `style.css` | Styling |
| `app.js` | Logic: loads config, calls the Supabase REST API with `fetch()`, renders the lists |
| `config.json` | Supabase URL, public publishable key, table name (loaded at runtime) |
| `info.json` | Student ID, application name, version |
| `database.sql` | Tables, seed data, Row Level Security policies |

## Database structure

**categories**

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint | primary key, generated always as identity |
| `name` | text | not null |

**tasks**

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint | primary key, generated always as identity |
| `title` | text | not null |
| `description` | text | optional |
| `completed` | boolean | default `false` |
| `category_id` | bigint | **foreign key** → `categories(id)` |

### Relationship: one-to-many

One category can have **many** tasks, and each task belongs to **at most one** category.
This is implemented with the foreign key `tasks.category_id references categories(id)`:
the database only accepts a `category_id` that exists in `categories` (or `null`).

Thanks to the foreign key, Supabase (PostgREST) can join the tables in one request:
`GET /tasks?select=*,categories(name)` returns every task with its category name embedded.

### Security

Row Level Security (RLS) is enabled on both tables. Policies allow the public `anon` role
(used by the publishable key) to select, insert, update and delete. Only the public
publishable key is stored in `config.json` — no secret/service_role key or database password.

## REST API — example curl requests

```bash
URL="https://trowgsecipwaygelsxdc.supabase.co/rest/v1"
KEY="sb_publishable_m9QrT-ssrHYUbdyu5bhvzA_WDjlltCw"

# List categories
curl "$URL/categories?select=*" -H "apikey: $KEY"

# Create a category
curl -X POST "$URL/categories" -H "apikey: $KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"name":"Sport"}'

# List tasks with category name (join)
curl "$URL/tasks?select=*,categories(name)" -H "apikey: $KEY"

# Tasks in category 1
curl "$URL/tasks?category_id=eq.1" -H "apikey: $KEY"

# Incomplete tasks
curl "$URL/tasks?completed=eq.false" -H "apikey: $KEY"

# Combined filter: incomplete tasks in category 1
curl "$URL/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false" -H "apikey: $KEY"

# Create a task
curl -X POST "$URL/tasks" -H "apikey: $KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"title":"New task","description":"Example","category_id":1}'

# Update a task (mark task 1 as completed)
curl -X PATCH "$URL/tasks?id=eq.1" -H "apikey: $KEY" \
  -H "Content-Type: application/json" -d '{"completed":true}'

# Delete a task
curl -X DELETE "$URL/tasks?id=eq.1" -H "apikey: $KEY"
```

## Running locally

`config.json` is loaded with `fetch()`, so open the app through a local web server
(not `file://`), e.g. VS Code "Live Server" or `python -m http.server`, then open
http://localhost:8000.

## Pull Requests

