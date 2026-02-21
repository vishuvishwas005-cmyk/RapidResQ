# Ambulance Priority System

Full-stack web application for real-time ambulance tracking, traffic signal control, and emergency routing.

## Tech Stack

- **Backend:** Django + Django REST Framework + Django Channels (WebSockets)
- **Frontend:** React + Vite + Tailwind CSS + Framer Motion
- **Database:** SQLite (default) / PostgreSQL (optional)
- **Map:** Leaflet.js

## Quick Start

### 1. Backend Setup

```bash
cd ambulance_priority_system/backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py loadsampledata

# For WebSocket support, use daphne:
daphne -b 127.0.0.1 -p 8000 backend.asgi:application

# Or for REST-only: python manage.py runserver
```

Backend runs at **http://127.0.0.1:8000**

### 2. Frontend Setup

Open a new terminal:

```bash
cd ambulance_priority_system/frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**

### 3. Access the App

- **Home:** http://localhost:5173
- **Ambulance Login:** Use AMB001, AMB002, or AMB003
- **Public Map:** View-only real-time map
- **Admin Dashboard:** View all ambulances, signals, and logs

## Project Structure

```
ambulance_priority_system/
├── backend/
│   ├── manage.py
│   ├── backend/           (Django config)
│   ├── users/             (Auth, roles)
│   ├── ambulances/        (Ambulance models, WebSocket consumer)
│   ├── signals/           (Traffic signals)
│   └── routes/            (Route data)
├── frontend/
│   ├── src/
│   │   ├── components/    (MapComponent, SignalButton, AmbulancePanel, UI)
│   │   ├── pages/         (AmbulanceLogin, PublicMapView, AdminDashboard)
│   │   └── services/      (api.js, websocket.js)
│   └── package.json
└── README.md
```

## Features

- **Ambulance Users:** Login with AMB001/AMB002/AMB003, select ambulance, set destination, press Emergency. Control signals along route.
- **Public Users:** View-only map of ambulances and signals in real time.
- **Admin:** Dashboard with ambulances, signals, trip logs, and signal logs.
- **Real-time:** WebSocket updates for ambulance movement and signal changes.
- **Map:** Leaflet map with markers, routes, and smooth animations.

## PostgreSQL (Optional)

Set `USE_POSTGRES=1` and configure:

- `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGHOST`, `PGPORT`

## Sample Data

- Ambulances: AMB001, AMB002, AMB003
- Traffic Signals: 4 along the sample route
- Sample route: Bangalore coordinates (12.97°N, 77.59°E) area
