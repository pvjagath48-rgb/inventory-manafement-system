# REST API Documentation

Base URL: `http://localhost:8080/api`

All responses follow the standard JSON envelope:

```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "timestamp": "2026-11-28T09:00:00Z"
}
```

Errors return an `ErrorResponse`:

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed. Please check the submitted fields.",
  "path": "/api/products",
  "timestamp": "2026-11-28T09:00:00Z",
  "validationErrors": {
    "sku": "SKU is required"
  }
}
```

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Authenticate with `usernameOrEmail` & `password`; returns JWT token and user profile |
| POST | `/api/auth/register` | Public | Register a new `STAFF` account (or `ADMIN` only if 0 users exist) |
| POST | `/api/auth/logout` | Public | Stateless logout confirmation |
| GET | `/api/auth/me` | Bearer | Get current authenticated user's profile |
| PUT | `/api/auth/profile` | Bearer | Update `fullName`, `email`, `phone` |
| PUT | `/api/auth/change-password` | Bearer | Verify `currentPassword` and set `newPassword` |

## User Management (`/api/users`) — `ADMIN` only

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | List paginated users (`search`, `page`, `size`, `sortBy`, `sortDir`) |
| GET | `/api/users/{id}` | Get user details |
| POST | `/api/users` | Create `ADMIN` or `STAFF` account |
| PUT | `/api/users/{id}` | Update user details, roles, or optional password |
| PATCH | `/api/users/{id}/status` | Activate/deactivate account (`{"active": false}`) |

## Categories (`/api/categories`)

- `GET /api/categories` (paginated + `search`)
- `GET /api/categories/all` (unpaged dropdown list)
- `GET /api/categories/{id}`
- `POST /api/categories` (`{"name", "description"}`)
- `PUT /api/categories/{id}`
- `DELETE /api/categories/{id}` (blocked if products reference category)

## Suppliers (`/api/suppliers`)

- `GET /api/suppliers` (paginated + `search`)
- `GET /api/suppliers/all`
- `GET /api/suppliers/{id}`
- `POST /api/suppliers` (`supplierName`, `companyName`, `email`, `phone`, `address`, `gstNumber`)
- `PUT /api/suppliers/{id}`
- `DELETE /api/suppliers/{id}` (blocked if referenced by products/purchases)

## Customers (`/api/customers`)

- `GET /api/customers` (paginated + `search`)
- `GET /api/customers/all`
- `GET /api/customers/{id}`
- `GET /api/customers/{id}/purchases` (customer's sales/invoice history)
- `POST /api/customers` (`name`, `email`, `phone`, `address`)
- `PUT /api/customers/{id}`
- `DELETE /api/customers/{id}` (blocked if referenced by sales)

## Products (`/api/products`)

- `GET /api/products` (`search`, `categoryId`, `supplierId`, `stockStatus` (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`), `activeOnly`, `page`, `size`, `sortBy`, `sortDir`)
- `GET /api/products/{id}`
- `POST /api/products` (`name`, `sku`, `barcode`, `categoryId`, `supplierId`, `purchasePrice`, `sellingPrice`, `quantity`, `minStockLevel`, `description`, `imageUrl`, `active`)
- `PUT /api/products/{id}`
- `DELETE /api/products/{id}` (blocked if product has purchase, sale, or stock movement history)

## Purchases (`/api/purchases`)

- `GET /api/purchases` (`search`, `supplierId`, `startDate`, `endDate`, `page`, `size`)
- `GET /api/purchases/{id}` (includes line items)
- `POST /api/purchases` — Transactional: locks products, computes line subtotals & `totalAmount`, increments stock, records `PURCHASE_IN` in `stock_movements`.

## Sales (`/api/sales`)

- `GET /api/sales` (`search`, `customerId`, `startDate`, `endDate`, `page`, `size`)
- `GET /api/sales/{id}` (includes line items and customer billing details)
- `POST /api/sales` — Transactional: locks products with `PESSIMISTIC_WRITE`, rejects inactive or insufficient stock (`400 Bad Request`), computes `subtotal`, `discountAmount`, `taxAmount`, `grandTotal`, deducts stock, records `SALE_OUT` in `stock_movements`.

## Inventory (`/api/inventory`)

- `GET /api/inventory` (`search`, `categoryId`, `stockStatus`, `page`, `size`)
- `GET /api/inventory/summary` (total units, low/out counts, cost & retail valuations)
- `GET /api/inventory/low-stock`
- `GET /api/inventory/out-of-stock`
- `GET /api/inventory/movements` (`productId`, `movementType`, `startDate`, `endDate`, `page`, `size`)
- `POST /api/inventory/adjust` (`productId`, `quantityChange`, `reason`) — prevents negative stock and logs `ADJUSTMENT_IN` / `ADJUSTMENT_OUT`.

## Dashboard (`/api/dashboard`)

- `GET /api/dashboard/summary`
- `GET /api/dashboard/sales-chart` (14-day daily overview & 6-month revenue vs purchase series)
- `GET /api/dashboard/recent-transactions` (recent sales, recent purchases, low-stock alerts)
- `GET /api/dashboard/top-products`

## Reports (`/api/reports`)

- `GET /api/reports/sales` (`period`: `DAILY`, `WEEKLY`, `MONTHLY`, `ANNUAL`, `CUSTOM`; `startDate`, `endDate`)
- `GET /api/reports/purchases` (`supplierId`, `startDate`, `endDate`)
- `GET /api/reports/inventory` (`filter`: `ALL`, `LOW_STOCK`, `OUT_OF_STOCK`)
- `GET /api/reports/revenue` (`startDate`, `endDate`)
- `GET /api/reports/suppliers`
- `GET /api/reports/customers`

## Health (`/api/health`)

- `GET /api/health` (public health check)
