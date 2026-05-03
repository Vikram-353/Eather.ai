# TaskFlow — Team Task Manager

A full-stack web app for managing projects, assigning tasks, and tracking team progress with role-based access control.

## 🚀 Tech Stack

- **Frontend**: React 18, Tailwind CSS, React Router v6, Axios
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Auth**: JWT (JSON Web Tokens) + bcryptjs
- **Deployment**: Railway

---

## ✨ Features

### Authentication
- Signup / Login with JWT tokens
- All new users start as regular members
- Protected routes (frontend + backend)

### Role-Based Access Control
| Feature | Member | Project Admin | Global Admin |
|---|---|---|---|
| View own projects | ✅ | ✅ | ✅ |
| Create projects | ✅ | ✅ | ✅ |
| Add members | ❌ | ✅ | ✅ |
| Delete projects | ❌ | ❌ | ✅ (owner) |
| Manage all users | ❌ | ❌ | ✅ |

### Projects
- Create, view, update, delete projects
- Color-coded projects
- Progress tracking (% complete)
- Team member management

### Tasks
- Create tasks with title, description, priority, status, due date, assignee
- Kanban board view (To Do / In Progress / Review / Done)
- List view with search & filters
- Inline status updates
- Overdue detection

### Dashboard
- Task completion stats
- Overdue alerts
- Recent activity
- Per-status breakdown

---

## 📦 Setup & Installation

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Install

```bash
git clone <your-repo>
cd team-task-manager

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 2. Backend Configuration

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/team-task-manager
JWT_SECRET=your_super_secret_key_here_make_it_long
FRONTEND_URL=http://localhost:3000
```

### 3. Frontend Configuration

```bash
cd frontend
cp .env.example .env
```

Edit `.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Run Development Servers

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm start
```

App runs at: `http://localhost:3000`
API runs at: `http://localhost:5000`

---

## 🌐 Deployment on Railway

### Backend Deployment

1. Push code to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Select your repo → choose `backend` folder (or set root dir to `/backend`)
4. Add environment variables in Railway dashboard:
   - `MONGO_URI` → your MongoDB Atlas connection string
   - `JWT_SECRET` → strong random string
   - `FRONTEND_URL` → your frontend Railway URL
5. Railway auto-detects Node.js and deploys

### Frontend Deployment

1. Create new Railway service → select `frontend` folder
2. Add environment variables:
   - `REACT_APP_API_URL` → your backend Railway URL + `/api`
3. Build command: `npm run build`
4. Deploy!

### MongoDB Atlas Setup
1. Create free cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create database user
3. Allow all IPs (0.0.0.0/0) in Network Access
4. Copy connection string and set as `MONGO_URI`

---

## 📡 API Reference

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Route | Description |
|---|---|---|
| GET | `/api/projects` | List user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/members` | Add member |
| DELETE | `/api/projects/:id/members/:userId` | Remove member |

### Tasks
| Method | Route | Description |
|---|---|---|
| GET | `/api/tasks` | List tasks (with filters) |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Get task |
| PUT | `/api/tasks/:id` | Update task |
| PATCH | `/api/tasks/:id/status` | Update status |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/tasks/dashboard/stats` | Dashboard stats |

**Query params for GET /api/tasks:**
- `project` — filter by project ID
- `status` — todo / in_progress / review / done
- `priority` — low / medium / high / urgent
- `myTasks=true` — only assigned to me
- `overdue=true` — past due date, not done

### Users (Admin only)
| Method | Route | Description |
|---|---|---|
| GET | `/api/users` | List all users |
| GET | `/api/users/search?email=...` | Search users |
| PUT | `/api/users/:id/role` | Change role |

---

## 📁 Project Structure

```
team-task-manager/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Project.js
│   │   └── Task.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── projects.js
│   │   ├── tasks.js
│   │   └── users.js
│   ├── middleware/
│   │   └── auth.js
│   ├── server.js
│   └── package.json
└── frontend/
    └── src/
        ├── components/
        │   ├── Layout.jsx
        │   ├── TaskCard.jsx
        │   └── TaskModal.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── SignupPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── ProjectsPage.jsx
        │   ├── ProjectDetailPage.jsx
        │   ├── TasksPage.jsx
        │   └── AdminPage.jsx
        └── utils/
            ├── api.js
            └── helpers.js
```

---

## 🔐 Security Features

- Passwords hashed with bcryptjs (12 rounds)
- JWT tokens (30d expiry)
- Route-level auth middleware
- Project-level access control
- Input validation with express-validator
- CORS configured

---

## 👤 Demo Accounts

After deploying, create accounts via Signup:
- All new users are regular members
- Project creators become admins for the projects they create
- Global admins can still be set via backend/user management
