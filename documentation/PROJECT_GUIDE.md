# StockPulse Inventory Management System — Project Guide

## 1. Architecture Overview

StockPulse uses a strict three-tier separated architecture:

- **Presentation Layer (`frontend/`)**: React 18 + Vite + Bootstrap 5 + Chart.js + Framer Motion communicating via Axios (`src/services/api.js`) with JWT Bearer headers.
- **Application / REST API Layer (`backend/`)**: Java 21 + Spring Boot 3.5 (Gradle Wrapper) with layered `controller -> service -> repository -> entity` architecture, Bean Validation, Spring Security + JWT, and `@Transactional` stock locking.
- **Persistence Layer (`database/`)**: MySQL 8 (`inventory_management` database) with 12 normalized tables, foreign keys, check constraints, and indexes.

## 2. End-to-End Business Workflows

### Authentication & Role-Based Access Control
1. On startup, `DataInitializer` ensures `ADMIN` and `STAFF` roles exist and creates an initial `ADMIN` user if `users` is empty (reading `APP_ADMIN_PASSWORD` or generating a secure one-time password logged to stdout).
2. Users sign in at `/login` (`POST /api/auth/login`), receiving a signed HS256 JWT token.
3. Protected frontend routes redirect unauthenticated users to `/login`; `/users` is restricted to `ADMIN` both in the React router (`AdminRoute`) and Spring Security (`hasRole('ADMIN')`).

### Purchase Workflow (Stock Replenishment)
1. Navigate to **Purchases -> New purchase**, select a supplier and add line items.
2. `PurchaseService.createPurchase` runs inside `@Transactional`:
   - Sorts product IDs deterministically and acquires `PESSIMISTIC_WRITE` locks.
   - Calculates line subtotals and total purchase cost using `BigDecimal`.
   - Increments `products.quantity` and records `PURCHASE_IN` entries in `stock_movements`.

### Sales & Billing Workflow (Concurrency-Safe Deduction)
1. Navigate to **Sales -> New sale**, choose a customer, add items, set discount %, tax %, and payment method.
2. `SaleService.createSale` runs inside `@Transactional`:
   - Acquires `PESSIMISTIC_WRITE` locks in sorted `productId` order to prevent overselling and deadlocks.
   - Verifies active product status and `quantity >= requestedQuantity`.
   - Computes `subtotal`, `discountAmount`, `taxAmount`, and `grandTotal` (`RoundingMode.HALF_UP`).
   - Deducts stock, saves the invoice, and logs `SALE_OUT` in `stock_movements`.
   - Generates a printable invoice modal (`window.print()`).

### Inventory Adjustments & Reporting
1. **Inventory** displays live cost and retail valuation, low-stock / out-of-stock filters, and manual stock adjustments (`ADJUSTMENT_IN` / `ADJUSTMENT_OUT`) that forbid negative balances.
2. **Stock Movements** shows the full immutable audit trail.
3. **Reports** provides Sales (Daily/Weekly/Monthly/Annual), Purchase, Inventory, Revenue, Supplier, and Customer reports with date filtering, print layout, and CSV export.
