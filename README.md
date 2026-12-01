# Inventory Management System

StockPulse is a full-stack inventory management application for maintaining product catalogs, suppliers, customers, purchases, sales, stock movements, reports, and role-based user access. It uses a React and Vite frontend, a Java 21 and Spring Boot REST API, and supports MySQL 8 or PostgreSQL.

## Features

- JWT authentication with persistent or session-only browser storage
- `ADMIN` and `STAFF` roles with protected API routes
- Category, supplier, customer, and product management
- Purchases that increase stock and record stock movements
- Sales that calculate discount and tax totals, update stock, and reject overselling
- Inventory summaries, low-stock and out-of-stock views, and adjustment history
- Dashboard summaries, sales charts, recent transactions, and top products
- Sales, purchase, inventory, revenue, supplier, and customer reports
- Paginated and sortable API responses
- Default administrator seeding and secure bcrypt passwords
- H2-backed integration tests that exercise the main inventory workflow

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite 6, React Router, Axios, Bootstrap 5, Chart.js, Framer Motion |
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA, Gradle |
| Authentication | JWT (JJWT) and bcrypt |
| Database | MySQL 8 or PostgreSQL; H2 for test execution |
| Testing | Spring Boot Test, MockMvc, JUnit 5, AssertJ |

## Project Structure

```text
Inventory-Management-System/
├── backend/
│   ├── src/main/java/com/inventory/
│   │   ├── controller/    # REST endpoints
│   │   ├── dto/           # Request and response models
│   │   ├── entity/        # JPA entities
│   │   ├── repository/    # Spring Data repositories
│   │   ├── security/      # JWT and Spring Security configuration
│   │   ├── service/       # Business and transaction logic
│   │   └── validation/    # Transaction validation helpers
│   └── src/test/          # Integration tests
├── frontend/
│   ├── src/
│   │   ├── context/       # Authentication and toast contexts
│   │   ├── services/      # Axios client and API service modules
│   │   ├── styles/        # Shared application CSS
│   │   └── utils/         # Formatting helpers
│   └── package.json
├── database/
│   ├── schema.sql         # Creates the database and tables
│   ├── sample_data.sql    # Optional demonstration data
│   └── README.md
└── documentation/
```

> **Frontend status:** the React application is complete, including authentication, dashboard, catalog CRUD screens, purchase and sales workflows, inventory adjustments, reports, user administration, profile settings, and responsive navigation.

## Free-tier deployment (Vercel + Render + PostgreSQL)

The backend includes a Render Blueprint and Dockerfile. This setup keeps the frontend on Vercel and runs the API on Render with a PostgreSQL database. Free service limits can include sleeping after inactivity and cold starts; check each provider's current plan limits before deploying.

1. Create a PostgreSQL database with a provider that offers a free plan, such as [Aiven PostgreSQL](https://aiven.io/pricing/postgresql). Keep its host, port, database name, username, and password private.
2. In Render, choose **New → Blueprint**, connect this GitHub repository, and follow the prompts from `render.yaml`. The Blueprint configures the API service and health check; enter the database and admin-password values when prompted. For `DB_URL`, use:

   ```text
   jdbc:postgresql://<host>:<port>/<database>?sslmode=require
   ```

3. Wait for the Render service to deploy and copy its public URL. Verify `https://<render-domain>/api/health` returns a successful health response.
4. In Vercel, open **Settings → Environment Variables** and set `VITE_API_BASE_URL` to `https://<render-domain>/api` for Production. The Render Blueprint sets `CORS_ALLOWED_ORIGINS` to this project's Vercel origin.
5. Redeploy the frontend in Vercel so Vite includes the API URL in its production build.

Do not put database credentials, admin passwords, or JWT secrets in GitHub. Enter them only in the hosting providers' environment-variable settings. Render free services can take time to wake after inactivity.

## Prerequisites

- Java 21 or newer
- Gradle wrapper support (the included `gradlew.bat` is recommended on Windows)
- Node.js 18 or newer and npm
- MySQL 8.x
- PowerShell or Command Prompt
- Optional: MySQL Workbench

## Setup

### 1. Clone the repository

```powershell
git clone <repository-url>
cd Inventory-Management-System
```

### 2. Initialize MySQL

Start MySQL, then run the schema script:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p < database\schema.sql
```

If MySQL is installed elsewhere, replace the executable path with the path to `mysql.exe`.

To add demo records:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p inventory_management < database\sample_data.sql
```

For a dedicated application account:

```sql
CREATE USER IF NOT EXISTS 'inventory_app'@'localhost'
  IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_app'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Configure the backend

Copy `backend/.env.example` to `backend/.env`, then set local values. Environment variables can also be exported directly in PowerShell.

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/inventory_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="<your-mysql-password>"
$env:JWT_SECRET="<replace-with-a-long-random-secret-at-least-32-characters>"
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173"
```

Backend environment variables:

| Variable | Required | Default | Purpose |
|---|---:|---|---|
| `DB_URL` | No | Local MySQL database URL | MySQL or PostgreSQL JDBC connection URL |
| `DB_USERNAME` | No | `root` | Database username |
| `DB_PASSWORD` | Yes for your MySQL setup | Empty | Database password |
| `JWT_SECRET` | Recommended | Empty | Signs and validates JWT tokens |
| `JWT_EXPIRATION_MS` | No | `86400000` | Token lifetime in milliseconds |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed browser origins |
| `APP_ADMIN_USERNAME` | No | `admin` | Initial administrator username |
| `APP_ADMIN_EMAIL` | No | `admin@inventory.local` | Initial administrator email |
| `APP_ADMIN_PASSWORD` | No | Empty | Initial administrator password |

Never commit real credentials or JWT secrets. If `APP_ADMIN_PASSWORD` is omitted, the backend generates a temporary password and writes it to the startup log. On first login, change it immediately.

### 4. Start the backend

```powershell
cd backend
.\gradlew.bat bootRun
```

The API starts at `http://localhost:8080`. Verify it at:

```powershell
curl http://localhost:8080/api/health
```

### 5. Configure the frontend

From the repository root:

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

The frontend is configured for `http://localhost:5173` and uses `VITE_API_BASE_URL=http://localhost:8080/api`.

## Usage

### Authentication

Login:

```powershell
curl.exe -X POST "http://localhost:8080/api/auth/login" `
  -H "Content-Type: application/json" `
  -d '{\"usernameOrEmail\":\"admin\",\"password\":\"<password>\"}'
```

A successful response contains a JWT in `data.token`. Send it on authenticated requests:

```powershell
curl.exe "http://localhost:8080/api/dashboard/summary" `
  -H "Authorization: Bearer <token>"
```

The browser API client stores the token and user in local storage for remembered sessions or session storage for non-persistent sessions.

### Example API requests

Create a category:

```powershell
curl.exe -X POST "http://localhost:8080/api/categories" `
  -H "Authorization: Bearer <token>" `
  -H "Content-Type: application/json" `
  -d '{\"name\":\"Electronics\",\"description\":\"Electronic inventory\"}'
```

Create a purchase:

```json
{
  "supplierId": 1,
  "notes": "Weekly restock",
  "items": [
    {
      "productId": 1,
      "quantity": 5,
      "unitPrice": 50000
    }
  ]
}
```

Create a sale:

```json
{
  "customerId": 1,
  "discountPercent": 5,
  "taxPercent": 18,
  "paymentMethod": "CARD",
  "items": [
    {
      "productId": 1,
      "quantity": 2
    }
  ]
}
```

The API returns resources in an envelope such as:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### Main API route groups

| Route | Purpose |
|---|---|
| `/api/auth/**` | Login, registration, profile, and password operations |
| `/api/users/**` | Administrator-only user management |
| `/api/categories/**` | Category CRUD operations |
| `/api/suppliers/**` | Supplier CRUD operations |
| `/api/customers/**` | Customer CRUD operations and purchase history |
| `/api/products/**` | Product CRUD operations |
| `/api/purchases/**` | Purchase creation and history |
| `/api/sales/**` | Sale creation and invoice history |
| `/api/inventory/**` | Stock summaries, movements, and adjustments |
| `/api/dashboard/**` | Dashboard data and charts |
| `/api/reports/**` | Sales, purchase, inventory, revenue, supplier, and customer reports |
| `/api/health` | Backend health check |

## Testing

Backend tests use an in-memory H2 database and do not require a separate database server:

```powershell
cd backend
.\gradlew.bat test
```

The integration suite verifies authentication, administrator authorization, category/supplier/customer creation, purchase and sale stock updates, overselling rejection, dashboard totals, and stock movements.

## Building

Build the backend:

```powershell
cd backend
.\gradlew.bat clean bootJar
```

The runnable JAR is written to `backend/build/libs/`.

Build the frontend, once `frontend/src/main.jsx` and the React entry components exist:

```powershell
cd frontend
npm run build
npm run preview
```

## Database Notes

- JPA uses `spring.jpa.hibernate.ddl-auto=update`, so schema objects are also managed by Hibernate at startup.
- The SQL files provide an explicit MySQL 8 initialization path; PostgreSQL deployments create tables through Hibernate.
- Stock and transaction updates should be tested through the API to preserve movement history and referential integrity.
- MySQL product and transaction values use decimal types for monetary amounts and integer quantities.

## Contributing

### Before you start

1. Create a focused branch from the active development branch.
2. Review the existing controller, DTO, service, repository, and entity pattern for the feature area.
3. Keep API changes backward compatible when possible.
4. Do not commit passwords, personal data, generated credentials, `.env` files, database dumps, or build output.

### Development workflow

1. Make focused changes in `backend`, `frontend`, or `database`.
2. Add or update integration tests for backend behavior.
3. Run the relevant backend tests and frontend build.
4. Verify the API with the H2 test profile or a local MySQL instance.
5. Update this README and any API documentation when setup or behavior changes.
6. Open a pull request with:
   - a concise summary;
   - the motivation and expected behavior;
   - test commands and results;
   - database migration or configuration impact, if applicable.

### Coding conventions

- Preserve Java package and layer boundaries under `com.inventory`.
- Use Spring validation annotations and existing exception handlers for invalid requests.
- Keep stock mutations transactional and record corresponding stock movements.
- Preserve the standard `{ success, message, data }` API response envelope.
- Use the existing Axios `inventoryApi` module for frontend API calls.
- Use environment variables for all environment-specific secrets and URLs.
- Add small, self-contained SQL scripts for schema changes rather than editing existing migration state unpredictably.

## Troubleshooting

### Backend cannot connect to MySQL

- Confirm MySQL is running and the database exists.
- Verify `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`.
- Confirm that the MySQL account can access `inventory_management`.
- If SSL configuration is required by the server, update `DB_URL` rather than disabling security in production.

### Login fails or credentials are missing

- Set `APP_ADMIN_PASSWORD` before the first backend startup for a known password.
- If no password is configured, inspect the backend startup log for the generated temporary password.
- Change the temporary password after the first login.

### Frontend cannot reach the backend

- Confirm the backend is running on port `8080`.
- Check `frontend/.env` for `VITE_API_BASE_URL`.
- Confirm `CORS_ALLOWED_ORIGINS` includes `http://localhost:5173`, or the deployed frontend origin.

### Tests fail on a clean checkout

- Run `.\gradlew.bat test` from `backend`.
- Ensure no stale test database state is reused; test configuration creates and drops an H2 database.
