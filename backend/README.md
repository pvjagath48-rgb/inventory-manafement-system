# Inventory Management System — Backend

Spring Boot 3.5 REST API (Java 21 target, Gradle Wrapper only — no Maven).

## Commands

```powershell
# Run tests (H2 MySQL compatibility mode)
.\gradlew.bat clean test

# Build runnable JAR
.\gradlew.bat clean build

# Run against MySQL 8
$env:DB_PASSWORD="your_mysql_password"
.\gradlew.bat bootRun
```

See `../README.md` and `.env.example` for environment variable configuration.
