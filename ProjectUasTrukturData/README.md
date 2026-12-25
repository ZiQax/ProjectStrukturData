# NiskalaFarm Monitor

A web-first farm sensor monitor for the Struktur Data final project. The interface and API are in Indonesian. Sensor input is manual or simulated; this project does not connect to physical IoT devices or send messages to external channels.

## Stack

- Frontend: React + TypeScript + Vite
- Backend: Python 3.11+ + FastAPI
- Storage: SQLite, with complete sensor and alert payloads encrypted using AES-256-GCM
- Authentication: Argon2id password hashes and expiring JWTs in HttpOnly cookies

## Run locally (Windows PowerShell)

### 1. Configure the backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Generate two independent secrets, then replace the matching values in `backend\.env`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -c "import secrets,base64; print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

Keep `.env` and the encryption key private. Losing or rotating `DATA_ENCRYPTION_KEY` without first decrypting and re-encrypting the database makes stored sensor and alert data unreadable. Production deployments must use HTTPS and set `APP_ENV=production` so the session cookie is Secure.

Start the API from the `backend` directory:

```powershell
uvicorn app.main:app --reload
```

Alternatively, run `py main.py` from `backend\app` to start the API without auto-reload.

Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`, create an account with a password of at least 12 characters, then choose **Isi 6 data simulasi** to explore the dashboard.

### Frontend structure

- `frontend\src\components\ui`: reusable buttons, cards, status tags, modal dialog, and brand mark
- `frontend\src\features\auth`: sign-in and registration screen
- `frontend\src\features\dashboard`: dashboard state, section navigation, sensor editor dialog, feedback alerts, and summary components
- `frontend\src\styles`: design tokens, shared components, page layouts, responsive rules, and motion
- `frontend\src\utils`: shared formatting helpers

### Optional administrator account

With the backend virtual environment active and `backend\.env` configured:

```powershell
python -m app.create_admin
```

The registration endpoint always creates a farmer account. The separate CLI is the only supported way to create or promote an administrator. `/api/admin/users` is administrator-only.

## Implemented functionality

| Requirement | Implementation |
|---|---|
| Sensor CRUD | Add, list, edit, delete, confirm deletion, and undo the latest action |
| Early warnings | Rule-based Normal / Waspada / Penting status and a FIFO alert queue |
| Trend | Fixed 24-reading circular array; trend is naik / turun / stabil |
| Search & sort | Merge sort for status/name/time/battery, binary search by ID, linear partial search |
| Persistence | SQLite stores encrypted JSON payloads for sensor and alert records |
| Access control | Farmer accounts own their sensor data; administrator-only user listing |
| Notifications | Queue and channel-ready status are present; WhatsApp, email, and Telegram delivery are not configured |
| Multi-user | Each authenticated account sees only its own sensors and alerts |

## Data structures

Manual implementations are in `backend/app/structures.py`: singly linked sensor list, linked FIFO queue, bounded LIFO undo stack, and fixed-size circular array. Merge sort and binary/linear search are implemented there as well. The SQLite database is the durable source of truth; in-memory structures are rebuilt from encrypted records at startup.

| Structure / algorithm | Operation | Complexity |
|---|---|---|
| Linked list | Append at tail | O(1) |
| Linked list | Find, remove, or replace by ID | O(n) |
| FIFO queue | Enqueue / dequeue | O(1) |
| Bounded stack | Push / pop (capacity 50) | O(1) |
| Circular array | Append / overwrite oldest (capacity 24) | O(1) |
| Merge sort | Sort n sensor records | O(n log n) time, O(n) extra space |
| Binary search | Find ID in an already sorted array | O(log n) |
| Linear search | Partial text match | O(n) |

ID lookup sorts the in-memory list before binary search, so the complete request costs O(n log n); the binary-search step itself is O(log n). Undo history is in memory and resets when the API process restarts. Sensor and queued-alert records persist in SQLite.

## Tests

From `backend` with dependencies installed:

```powershell
pytest
```
