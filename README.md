# FinTrack – Personal Finance & Expense Management System

A MERN-stack capstone project that helps users record income and expenses, manage monthly budgets, track savings goals and understand their spending through visual reports.

## Student Details

| Particular | Details |
|---|---|
| Student Name | Shivanshu Shukla |
| Roll Number | 2501060131 |
| Course | BCA (AI & DS) |
| Semester | 3rd Semester |
| Section | B |
| Academic Session | 2026–27 |
| Subject | Backend Web Development |
| Submitted To | Mohd Shadav |
| Designation | SDE & Technical Trainer |
| Project Theme | Personal Finance & Expense Management System |

## Live Deployment

| Component | Link |
|---|---|
| Live Application | [Launch FinTrack](https://fintrack-frontend-s954.onrender.com) |
| Backend API | [FinTrack Backend](https://fintrack-backend-eghc.onrender.com) |
| Source Code | [GitHub Repository](https://github.com/Shivanshu26-bit/Full-Stack-Development-Capstone-FinTrack) |

### Deployment Architecture

- **Frontend:** React.js and Vite — Render Static Site
- **Backend:** Node.js and Express.js — Render Web Service
- **Database:** MongoDB Atlas
- **Authentication:** JWT and bcryptjs
- **Version Control:** Git and GitHub

The application is deployed online and can operate independently of the developer's local computer.

**Note:** The backend uses Render's free hosting tier, so the initial request after inactivity may take longer.

## Live application

Deployment pending. Add the public frontend URL here after successful deployment.

## Features

- User registration, login and logout using JWT authentication.
- Create, view, edit and delete income and expense transactions.
- Category, type, month and text-based transaction filtering.
- Monthly income, expenses and balance summaries; bar and doughnut charts.
- Monthly budget management, with warnings at 80% and 100% usage.
- Savings goals with progress tracking.
- CSV transaction reports for spreadsheet analysis.
- Responsive interface, input validation and user-specific authorization.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, CSS, Recharts |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Version control | Git, GitHub |

## Architecture

```text
React frontend -> HTTP / JSON -> Express REST API -> Mongoose -> MongoDB
```

Protected requests send a Bearer token. The backend verifies the token and filters financial queries by the authenticated user's ID.

## Project structure

```text
FinTrack-Capstone/
  backend/
    middleware/auth.js
    models/index.js
    routes/auth.js
    routes/finance.js
    server.js
    test-api.ps1
    .env.example
    package.json
  frontend/
    src/App.jsx
    src/api.js
    src/main.jsx
    src/utils.js
    src/styles.css
    .env.example
    index.html
    package.json
    vite.config.js
  .gitignore
  README.md
```

## Local setup (Windows CMD)

Prerequisites: Node.js and npm, Git, and a running local MongoDB service (or an Atlas connection string). Use a supported Node version compatible with the installed dependencies.

Clone this repository using its GitHub clone URL, and open the cloned folder. In the first CMD window:

```cmd
cd backend
npm ci
copy .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit `backend/.env` in VS Code. Replace the placeholder JWT secret with the generated value. The local configuration is:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/fintrack
JWT_SECRET=your_secret_here
CLIENT_ORIGIN=http://localhost:5173
```

Start the backend:

```cmd
npm start
```

In a second CMD window opened at the project root:

```cmd
cd frontend
npm ci
copy .env.example .env
npm run dev
```

Open http://localhost:5173. Keep both terminals running. The frontend's local `VITE_API_URL` is `http://localhost:5000/api`.

To create the production frontend build, run `npm run build` inside `frontend`.

## API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Backend health response |
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/finance/transactions` | List or create transactions |
| PUT, DELETE | `/api/finance/transactions/:id` | Update or delete a transaction |
| GET, PUT | `/api/finance/budget/:month` | View or set monthly budget |
| GET, POST | `/api/finance/goals` | List or create goals |
| PUT, DELETE | `/api/finance/goals/:id` | Update or delete a goal |

All finance endpoints and the user profile endpoint require an Authorization header with a valid Bearer token.

## Database collections

- **Users:** name, email, password hash.
- **Transactions:** user reference, type, amount, category, description, date.
- **Budgets:** user reference, month and spending limit; unique user/month pair.
- **Goals:** user reference, goal name, target amount and amount saved.

## Testing

With the local backend running, open PowerShell in the `backend` directory and run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\test-api.ps1
```

Local verification: all 20 API tests passed, including authentication, transaction and goal CRUD, budget management, invalid input rejection and account isolation. The Vite production build also succeeded. Dashboard, budget warning, savings goal and CSV export were exercised through the browser.

## Deployment and security

The intended deployment uses Render for the frontend and backend, and MongoDB Atlas for the cloud database. The hosted frontend needs `VITE_API_URL` set to the hosted backend URL ending in `/api`. The backend needs `MONGO_URI`, `JWT_SECRET` and `CLIENT_ORIGIN` set through its hosting environment. Never commit `.env` files or credentials.

FinTrack is an academic demonstration with manually entered financial data. It does not connect to banks, move funds or provide financial advice. Savings goals are separate from transaction balances. Logout removes the client token; it does not revoke already-issued JWTs before expiry. A production service would need further security hardening, monitoring and operational controls.
