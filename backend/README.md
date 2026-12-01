# Inventory Management System — Backend

Spring Boot 3.5 REST API (Java 21 target, Gradle Wrapper only — no Maven). MySQL and PostgreSQL are supported.

## Commands

```powershell
# Run tests (H2 in-memory database)
.\gradlew.bat clean test

# Build runnable JAR
.\gradlew.bat clean build

# Run against MySQL 8 (or provide a PostgreSQL JDBC URL in DB_URL)
$env:DB_PASSWORD="your_mysql_password"
.\gradlew.bat bootRun
```

See `../README.md` and `.env.example` for environment variable configuration.

## Render deployment

The repository includes a Render Blueprint and Dockerfile. Create a PostgreSQL database,
then create a Blueprint from this repository and provide the requested backend variables.
Use the PostgreSQL JDBC URL from your database provider in `DB_URL`, with `?sslmode=require`
when required by the provider. Set `CORS_ALLOWED_ORIGINS` to the deployed frontend origin.
