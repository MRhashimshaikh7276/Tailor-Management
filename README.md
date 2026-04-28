# RCITMS — Raw Clothing Inventory & Tailoring Management System

A full-stack, production-ready enterprise web application for managing cloth inventory, tailor assignments, customer orders, accessories, and profit analytics.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + React Router 6 |
| Backend | Node.js + Express.js |
| Database | MySQL 8 + Sequelize ORM |
| Auth | JWT + Refresh Tokens |
| Charts | Recharts |
| Styling | Pure CSS Design System |
| DevOps | Docker + Docker Compose |

---

## 📁 Project Structure

```
rcitms/
├── backend/
│   ├── src/
│   │   ├── config/         # App + DB config
│   │   ├── models/         # Sequelize models
│   │   ├── migrations/     # DB migrations
│   │   ├── seeders/        # Initial data
│   │   ├── middleware/     # Auth, validation, error handler
│   │   ├── routes/         # All API routes
│   │   ├── controllers/    # Request handlers
│   │   ├── services/       # Business logic
│   │   └── utils/          # Logger, pagination, responses
│   ├── .env.example
│   ├── .sequelizerc
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios config + API calls
│   │   ├── context/        # AuthContext
│   │   ├── hooks/          # useFetch custom hook
│   │   ├── components/     # Sidebar, Header
│   │   ├── pages/          # All page components
│   │   ├── routes/         # ProtectedRoute
│   │   └── styles/         # Global CSS design system
│   ├── public/
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
- Node.js >= 18
- MySQL 8.x running locally
- npm or yarn

### 1. Database Setup
```bash
mysql -u root -p -e "CREATE DATABASE rcitms_db;"
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your DB credentials and JWT secrets

npm install
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```
Backend runs at: `http://localhost:5000`

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Edit REACT_APP_API_URL if needed

npm install
npm start
```
Frontend runs at: `http://localhost:3000`

---

## 🐳 Docker Deployment

```bash
# Build and start all services
docker-compose up --build -d

# Run migrations inside container
docker exec rcitms-backend npx sequelize-cli db:migrate
docker exec rcitms-backend npx sequelize-cli db:seed:all

# View logs
docker-compose logs -f backend
```

App will be available at `http://localhost:3000`

---

## 🔐 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@rcitms.com | Admin@123 |
| Manager | manager@rcitms.com | Manager@123 |
| Tailor | raju@rcitms.com | Tailor@123 |
| Tailor | suresh@rcitms.com | Tailor@123 |

---

## 📡 API Overview

Base URL: `http://localhost:5000/api/v1`

| Module | Endpoints |
|--------|-----------|
| Auth | POST /auth/login, /auth/refresh, /auth/logout |
| Users | GET/POST/PUT/DELETE /users |
| Inventory | GET/POST /inventory/lots, /inventory |
| Accessories | GET/POST /accessories, /accessories/templates |
| Customers | GET/POST/PUT /customers |
| Orders | GET/POST /orders, PATCH /orders/:id/status |
| Tailors | GET /tailors, GET /tailors/workload (admin, manager, staff), POST /tailors/assign, PATCH /tailors/assignments/:id/complete |
| Reports | GET /reports/dashboard, /reports/profit-loss, /reports/tailor-performance |

---

## 💡 Key Features

- **Lot-based cloth inventory** with low stock alerts
- **Transactional order creation** — stock deducted atomically with row-level locking
- **Accessory templates** auto-apply and auto-deduct when order is placed
- **Cost engine** — per garment: cloth cost + accessory cost + labor cost = profit
- **Tailor workload tracking** with completion rates
- **Role-based access control** — admin / manager / staff / tailor
- **JWT with refresh tokens** — 15min access, 7 day refresh
- **Dashboard KPIs + charts** — revenue, profit, orders by status
- **Date-range P&L reports**
- **Responsive dark UI** with custom CSS design system

---

## 🔒 Security

- bcrypt password hashing (cost 12)
- JWT with short expiry + rotating refresh tokens
- Rate limiting on all endpoints (20/15min for auth)
- Helmet HTTP headers
- CORS whitelist
- Parameterized queries via Sequelize (no SQL injection)
- Soft deletes (paranoid mode) for data recovery
- Input validation with Joi

---

## 🗃️ Database Migrations

```bash
# Run all migrations
npx sequelize-cli db:migrate

# Rollback last migration
npx sequelize-cli db:migrate:undo

# Rollback all
npx sequelize-cli db:migrate:undo:all

# Run seeders
npx sequelize-cli db:seed:all
```

---

## 📊 Cost Calculation Formula

```
Cloth Cost      = quantity_used × lot.purchase_price_per_unit
Accessory Cost  = Σ (template_item.quantity × accessory.cost_per_unit)
Labor Cost      = tailor_assignment.labor_cost

Total Item Cost = Cloth + Accessory + Labor
Item Profit     = selling_price - Total Item Cost
Order Profit    = Σ Item Profits
Profit Margin % = (Order Profit / Total Selling Price) × 100
```

---

## 🏗️ Production Deployment Checklist

- [ ] Set strong JWT secrets (256-bit random)
- [ ] Set `NODE_ENV=production`
- [ ] Configure MySQL with proper user permissions
- [ ] Enable SSL/TLS (Let's Encrypt or ACM)
- [ ] Set up Nginx as reverse proxy
- [ ] Configure PM2 for process management
- [ ] Set up automated MySQL backups
- [ ] Configure log rotation
- [ ] Set up monitoring (PM2 + Grafana or CloudWatch)
