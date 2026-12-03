# StockFlow

**StockFlow** is a web-based Inventory & Sales Order Management application. It streamlines product catalog management, low-stock monitoring, inbound/outbound stock movement auditing, and transactional customer order processing and cancellation.

---

## Key Features

* **Product Management (CRUD & Filtering)**
  * Create, update, and delete products (with deletion protection if the product already has transaction or movement history).
  * Search products by **SKU** or **Name**, and filter by status (**All**, **Active**, **Inactive**, **Low Stock**).
* **Stock Adjustments & Movement History**
  * Adjust inbound (`in`) and outbound (`out`) stock with overdraw validation to prevent negative inventory.
  * Track complete stock mutation logs with optional notes and the latest movement timestamp (**Last Movement**).
* **Sales Order Management**
  * Create new sales orders with server-side total calculation and atomic stock deduction (database transactions with `FOR UPDATE` row-level locking).
  * Cancel orders (`CANCELLED`), automatically restoring associated product stock and logging the reversal into stock movements.

---

## Tech Stack

### Backend
* **Language:** Go (Golang)
* **Web Framework:** Gin (`github.com/gin-gonic/gin`)
* **Database & Driver:** PostgreSQL + `pgx/v5` (`pgxpool`)
* **Architecture:** Layered Architecture (`models` → `repository` → `service` → `handlers` → `router` & `di`)

### Frontend
* **Framework & Language:** React + TypeScript
* **Build Tool:** Vite
* **Styling:** Tailwind CSS
* **Routing:** React Router

---

## Project Structure

```text
stockflow/
├── backend/
│   ├── cmd/
│   │   └── main.go               # Backend server entry point
│   ├── docs/                     # API documentation / specs
│   ├── internal/
│   │   ├── di/                   # Dependency injection wiring
│   │   ├── handlers/             # HTTP request handlers (Gin)
│   │   ├── middleware/           # CORS & HTTP middlewares
│   │   ├── models/               # Domain structs, request & response DTOs
│   │   ├── repository/           # PostgreSQL queries & database transactions
│   │   ├── router/               # API endpoint definitions & routing
│   │   └── service/              # Business logic & validation
│   ├── migrations/               # SQL database migration schemas
│   ├── .env                      # Backend environment configuration
│   └── go.mod
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/                  # HTTP client (`client.ts`)
    │   ├── components/           # UI components (ProductPage, OrderPage, Modals)
    │   ├── hooks/                # Custom React hooks (`useProducts`, etc.)
    │   ├── pages/                # Main application pages
    │   ├── types/                # TypeScript type definitions (`api.ts`)
    │   └── utils/                # Formatting helpers (Rupiah currency, relative time)
    └── package.json

