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

## Prerequisites

Ensure the following tools are installed on your machine:
* **Go** 1.21 or higher
* **Node.js** 18+ and **npm**
* **PostgreSQL** 14+

---

## Getting Started

### 1. Clone the Repository
```bash
git clone [https://github.com/hilmy07/stockflow.git](https://github.com/hilmy07/stockflow.git)
cd stockflow
```

### 2. Database & Backend Setup

#### 1. Create a new PostgreSQL database (e.g., stockflow) and run the SQL migration files located in backend/migrations/.

#### 2. Navigate to the backend directory and configure your .env file:
```bash
cd backend
```
#### Example .env configuration:
```bash
DATABASE_URL=postgres://postgres:password@localhost:5432/stockflow?sslmode=disable
PORT=8000
```

#### 3. Download Go dependencies and start the server:
```bash
go mod tidy
go run cmd/main.go
```

### 3. Frontend Setup

#### 1. Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

##### 2. Install dependencies and start the development server:
```bash
npm install
npm run dev
```
#### The frontend application will be accessible at http://localhost:5173.

## API Endpoints

### Products

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Retrieve paginated product list (supports `search`, `page`, `limit`) |
| `POST` | `/api/products` | Create a new product |
| `PUT` | `/api/products/:id` | Update product details |
| `DELETE` | `/api/products/:id` | Delete a product (only if it has no stock movement history) |
| `POST` | `/api/products/:id/adjust` | Adjust stock inbound (`in`) or outbound (`out`) |
| `GET` | `/api/products/:id/movements` | Retrieve stock movement history for a product |

### Orders

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/orders` | Retrieve sales order list |
| `GET` | `/api/orders/:id` | Retrieve order details including line items |
| `POST` | `/api/orders` | Create a new order and automatically deduct product stock |
| `POST` | `/api/orders/:id/cancel` | Cancel an order and restore product stock |
