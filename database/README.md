# Database Initialization Guide (MySQL 8)

## Prerequisites
- MySQL Server 8.x running on `localhost:3306`
- MySQL CLI (`mysql`) or MySQL Workbench

## 1. Create Schema & Tables
Run the schema script to create the `inventory_management` database and all 12 tables:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p < schema.sql
```

## 2. Load Sample Data (Optional for Demo/Testing)
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p inventory_management < sample_data.sql
```

## 3. Recommended Dedicated App User (Optional Best Practice)
```sql
CREATE USER IF NOT EXISTS 'inventory_app'@'localhost' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_app'@'localhost';
FLUSH PRIVILEGES;
```

## 4. Environment Variables for Backend
Configure the backend environment variables (see `backend/.env.example`):
- `DB_URL=jdbc:mysql://localhost:3306/inventory_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC`
- `DB_USERNAME=root` (or `inventory_app`)
- `DB_PASSWORD=<your-mysql-password>`
- `JWT_SECRET=<base64-or-long-random-secret>`

## 5. Default Application Credentials
On first backend startup, `DataInitializer` automatically seeds the `ADMIN` and `STAFF` roles and creates a default admin account if none exists (configurable via `APP_ADMIN_USERNAME` and `APP_ADMIN_PASSWORD` environment variables). Change the default password immediately after your first login from **Profile** or **User Management**.
