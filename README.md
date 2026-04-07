# Smart Study Planner

Smart Study Planner is a full-stack study management app built with React, Vite, Express, and MongoDB. It helps students manage subjects, tasks, schedules, weekly tests, and progress stats from one dashboard.

## Features

- User registration and login with JWT authentication
- Subject management
- Task creation, filtering, updating, and deletion
- Study schedule planning
- Weekly test generation and evaluation
- Stats dashboard for study progress
- Responsive React frontend with protected routes

## Project Structure

```text
student-task-project-send/
|-- client/   # React + Vite frontend
|-- server/   # Express + MongoDB backend
|-- README.md
`-- .gitignore
```

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, React Router, Axios
- Backend: Node.js, Express, Mongoose, JWT, bcrypt
- Database: MongoDB
- AI integration: Gemini API with sample-question fallback

## Prerequisites

- Node.js 18+
- npm
- MongoDB connection string

## Environment Variables

Create a `server/.env` file with:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Notes:

- `GEMINI_API_KEY` is optional. If it is missing or left as a placeholder, the app falls back to sample test questions.
- The frontend uses the Vite dev server proxy, so API requests from `client` are forwarded to `http://localhost:5000`.

## Installation

Install dependencies for both apps:

```bash
cd server
npm install

cd ../client
npm install
```

## Running the Project

Start the backend:

```bash
cd server
npm start
```

Start the frontend in a separate terminal:

```bash
cd client
npm run dev
```

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

## Available Scripts

### Server

```bash
npm start
```

### Client

```bash
npm run dev
npm run build
npm run preview
```

## API Areas

- `/api/auth`
- `/api/subjects`
- `/api/tasks`
- `/api/schedule`
- `/api/tests`
- `/api/stats`
