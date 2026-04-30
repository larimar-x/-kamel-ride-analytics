# Kamel Ride Analytics

A full-stack web application for analyzing ride-sharing analytics with real-time data visualization.

---

## Prerequisites

Make sure you have:
- Node.js (v16 or higher)
- npm

---

## Project Structure

```
kamel-ride-analytics/
├── backend/            # Express API server
├── frontend/frontend/  # React + Vite frontend
```

---

## Getting Started

### 1. Backend Setup

```bash
cd backend
npm install
```

⚠️ Seed the database (required before running frontend):

```bash
npm run seed
```

Start backend:

```bash
npm run dev
```

Backend runs at:
```
http://localhost:3000
```

---

### 2. Frontend Setup

Open a new terminal:

```bash
cd frontend/frontend
npm install
npm run dev
```

Open in browser:
```
http://localhost:5173
```

---

## API Endpoints

```
GET /analytics/summary
GET /analytics/funnel
GET /analytics/trend
GET /analytics/routes
GET /analytics/insights
GET /analytics/anomalies
GET /analytics/anomaly-insights
GET /analytics/user-segments
```

Example:
```
http://localhost:3000/analytics/summary?range=7d
```

---

## Available Scripts

### Backend
- `npm run dev` – start server
- `npm run seed` – generate sample data

### Frontend
- `npm run dev` – start dev server
- `npm run build` – build for production
- `npm run preview` – preview build

---

## Technology Stack

### Backend
- Express
- TypeScript
- SQLite

### Frontend
- React
- TypeScript
- Vite
- Recharts

---

## Troubleshooting

**Nothing showing in dashboard?**
- Make sure you ran:
```bash
npm run seed
```

**Port already in use?**
- Backend: 3000  
- Frontend: 5173  

**Dependencies missing?**
```bash
npm install
```

---

## Author

Yunle X