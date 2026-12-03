# Smart Expense Tracker

A full-stack expense tracker built for Assessment 3, 4 and 5.

## Technology
- Frontend: HTML, CSS, Vanilla JavaScript, Chart.js
- Backend: Node.js + Express
- Database: Supabase PostgreSQL
- Frontend hosting: Cloudflare Pages
- Backend hosting: Render
- Version control: GitHub

## Features
- Register and log in with JWT authentication
- Add, edit and delete income/expense transactions
- Filter transactions by type and month
- Dashboard totals: income, expenses and balance
- Monthly expense chart and category breakdown
- Responsive interface

## Project structure
```text
smart-expense-tracker/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── config.js
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   ├── supabase.js
│   │   ├── middleware/auth.js
│   │   └── routes/
│   │       ├── auth.js
│   │       └── transactions.js
│   ├── package.json
│   └── .env.example
├── database/
│   └── schema.sql
└── README.md
```

## 1. Create the database
1. Create a project at https://supabase.com.
2. Open SQL Editor.
3. Run the SQL in `database/schema.sql`.
4. In Project Settings → API, copy the Project URL and `service_role` key.
   Keep the service role key private. Never put it in frontend code or GitHub.

## 2. Run the backend locally
```bash
cd backend
npm install
cp .env.example .env
```
Fill `.env` with your Supabase URL, Supabase service role key and a long random JWT secret.

```bash
npm run dev
```
Backend runs at `http://localhost:5000`.

## 3. Run the frontend locally
Set `API_BASE_URL` in `frontend/config.js` to `http://localhost:5000/api`.
Open `frontend/index.html` using a local static server (for example VS Code Live Server).

## 4. Deploy backend to Render
1. Push the project to a public GitHub repository.
2. In Render, create **New → Web Service** and connect the repository.
3. Set Root Directory to `backend`.
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `CLIENT_ORIGIN` (your Cloudflare Pages URL; update after frontend deployment)
   - `NODE_ENV=production`
7. Deploy. Test `https://YOUR-RENDER-SERVICE.onrender.com/api/health`.

## 5. Deploy frontend to Cloudflare Pages
1. In Cloudflare, create a Pages project and connect the same GitHub repository.
2. Set the project root/build output directory to `frontend` (no build command required).
3. Deploy.
4. Update `frontend/config.js` with your Render backend URL, ending in `/api`.
5. Commit and push the change to GitHub so Pages redeploys.
6. Set Render's `CLIENT_ORIGIN` to your Cloudflare Pages URL and redeploy the backend.

## Assessment submission
- Assessment 3: Cloudflare Pages frontend URL.
- Assessment 4: Public GitHub repository URL.
- Assessment 5: Cloudflare frontend URL + Render backend URL.

## Important
This is a teaching/demo project. Use a strong `JWT_SECRET`; keep the Supabase service-role key only on the backend. For a real production system, add email verification, password reset, rate limiting, audit logging and stricter deployment security.
