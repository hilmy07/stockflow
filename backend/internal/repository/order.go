package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/hilmy07/stockflow/internal/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type OrderRepository struct {
	db *pgxpool.Pool
}

var (
	ErrOrderNotFound         = errors.New("order not found")
	ErrOrderAlreadyCancelled = errors.New("order is already cancelled")
)

func (r *OrderRepository) CancelOrder(ctx context.Context, orderID int) (models.Order, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return models.Order{}, err
	}
	defer tx.Rollback(ctx)

	// 1. Kunci baris sales_orders (FOR UPDATE) dan baca datanya
	var order models.Order
	err = tx.QueryRow(ctx, `
		SELECT id, customer, status, total, created_at, cancelled_at
		FROM sales_orders
		WHERE id = $1
		FOR UPDATE
	`, orderID).Scan(
		&order.ID,
		&order.Customer,
		&order.Status,
		&order.Total,
		&order.CreatedAt,
		&order.CancelledAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.Order{}, ErrOrderNotFound
		}
		return models.Order{}, err
	}

	// 2. Cek apakah order sudah CANCELLED
	if order.Status == "CANCELLED" {
		return models.Order{}, ErrOrderAlreadyCancelled
	}

	// 3. Ambil semua item (sku, qty) dari sales_order_items
	rows, err := tx.Query(ctx, `
		SELECT sku, qty
		FROM sales_order_items
		WHERE order_id = $1
	`, orderID)
	if err != nil {
		return models.Order{}, err
	}

	var items []models.OrderItem
	for rows.Next() {
		var item models.OrderItem
		if err := rows.Scan(&item.SKU, &item.Qty); err != nil {
			rows.Close()
			return models.Order{}, err
		}
		items = append(items, item)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return models.Order{}, err
	}

	// 4. Kembalikan stok ke products berdasarkan SKU & catat ke stock_movements
	note := fmt.Sprintf("Order #%d cancelled", orderID)
	for _, item := range items {
		var productID int
		err := tx.QueryRow(ctx, `
			UPDATE products
			SET stock = stock + $1
			WHERE sku = $2
			RETURNING id
		`, item.Qty, item.SKU).Scan(&productID)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return models.Order{}, ErrProductNotFound
			}
			return models.Order{}, err
		}

		_, err = tx.Exec(ctx, `
			INSERT INTO stock_movements (product_id, type, qty, note)
			VALUES ($1, 'in', $2, $3)
		`, productID, item.Qty, note)
		if err != nil {
			return models.Order{}, err
		}
	}

	// 5. Update status menjadi 'CANCELLED' dan isi cancelled_at = NOW()
	err = tx.QueryRow(ctx, `
		UPDATE sales_orders
		SET status = 'CANCELLED',
		    cancelled_at = NOW()
		WHERE id = $1
		RETURNING id, customer, status, total, created_at, cancelled_at
	`, orderID).Scan(
		&order.ID,
		&order.Customer,
		&order.Status,
		&order.Total,
		&order.CreatedAt,
		&order.CancelledAt,
	)
	if err != nil {
		return models.Order{}, err
	}

	// 6. Commit transaksi
	if err := tx.Commit(ctx); err != nil {
		return models.Order{}, err
	}

	return order, nil
}

var (
	ErrProductInactive = errors.New("product is inactive")
)

type OrderInsufficientStockError struct {
	SKU       string
	Available int
}

func (e *OrderInsufficientStockError) Error() string {
	return fmt.Sprintf("insufficient stock for sku %s: available %d", e.SKU, e.Available)
}

func (r *OrderRepository) CreateOrder(ctx context.Context, req models.CreateOrderRequest) (models.OrderDetail, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return models.OrderDetail{}, err
	}
	defer tx.Rollback(ctx)

	type validatedItem struct {
		ProductID int
		SKU       string
		Qty       int
		UnitPrice int
	}

	var validatedItems []validatedItem
	totalAmount := 0

	// 1. Kunci baris produk (FOR UPDATE), validasi ketersediaan & stok, hitung total
	for _, item := range req.Items {
		var productID, unitPrice, currentStock int
		var isActive bool

		err := tx.QueryRow(ctx, `
			SELECT id, price, stock, is_active
			FROM products
			WHERE sku = $1
			FOR UPDATE
		`, item.SKU).Scan(&productID, &unitPrice, &currentStock, &isActive)

		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return models.OrderDetail{}, fmt.Errorf("%w: %s", ErrProductNotFound, item.SKU)
			}
			return models.OrderDetail{}, err
		}

		if !isActive {
			return models.OrderDetail{}, fmt.Errorf("%w: %s", ErrProductInactive, item.SKU)
		}

		if item.Qty > currentStock {
			return models.OrderDetail{}, &OrderInsufficientStockError{
				SKU:       item.SKU,
				Available: currentStock,
			}
		}

		totalAmount += unitPrice * item.Qty
		validatedItems = append(validatedItems, validatedItem{
			ProductID: productID,
			SKU:       item.SKU,
			Qty:       item.Qty,
			UnitPrice: unitPrice,
		})
	}

	// 2. Insert ke sales_orders dengan total hasil hitungan server
	var order models.OrderDetail
	err = tx.QueryRow(ctx, `
		INSERT INTO sales_orders (customer, status, total)
		VALUES ($1, 'CREATED', $2)
		RETURNING id, customer, status, total, created_at, cancelled_at
	`, req.Customer, totalAmount).Scan(
		&order.ID,
		&order.Customer,
		&order.Status,
		&order.Total,
		&order.CreatedAt,
		&order.CancelledAt,
	)
	if err != nil {
		return models.OrderDetail{}, err
	}

	// 3. Insert ke sales_order_items, kurangi stok products, dan catat stock_movements
	note := fmt.Sprintf("Order #%d created", order.ID)
	order.Items = make([]models.OrderItemDetail, 0, len(validatedItems))

	for _, vItem := range validatedItems {
		var createdItem models.OrderItemDetail
		err := tx.QueryRow(ctx, `
			INSERT INTO sales_order_items (order_id, sku, qty, unit_price)
			VALUES ($1, $2, $3, $4)
			RETURNING id, order_id, sku, qty, unit_price
		`, order.ID, vItem.SKU, vItem.Qty, vItem.UnitPrice).Scan(
			&createdItem.ID,
			&createdItem.OrderID,
			&createdItem.SKU,
			&createdItem.Qty,
			&createdItem.UnitPrice,
		)
		if err != nil {
			return models.OrderDetail{}, err
		}
		order.Items = append(order.Items, createdItem)

		// Kurangi stok produk
		_, err = tx.Exec(ctx, `
			UPDATE products
			SET stock = stock - $1
			WHERE id = $2
		`, vItem.Qty, vItem.ProductID)
		if err != nil {
			return models.OrderDetail{}, err
		}

		// Catat pergerakan stok keluar ('out')
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_movements (product_id, type, qty, note)
			VALUES ($1, 'out', $2, $3)
		`, vItem.ProductID, vItem.Qty, note)
		if err != nil {
			return models.OrderDetail{}, err
		}
	}

	// 4. Commit seluruh transaksi
	if err := tx.Commit(ctx); err != nil {
		return models.OrderDetail{}, err
	}

	return order, nil
}

func (r *OrderRepository) GetOrderByID(ctx context.Context, orderID int) (models.OrderDetail, error) {
	// 1. Ambil data header sales_orders
	var order models.OrderDetail
	err := r.db.QueryRow(ctx, `
		SELECT id, customer, status, total, created_at, cancelled_at
		FROM sales_orders
		WHERE id = $1
	`, orderID).Scan(
		&order.ID,
		&order.Customer,
		&order.Status,
		&order.Total,
		&order.CreatedAt,
		&order.CancelledAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.OrderDetail{}, ErrOrderNotFound
		}
		return models.OrderDetail{}, err
	}

	// 2. Ambil daftar items dari sales_order_items
	rows, err := r.db.Query(ctx, `
		SELECT id, order_id, sku, qty, unit_price
		FROM sales_order_items
		WHERE order_id = $1
		ORDER BY id ASC
	`, orderID)
	if err != nil {
		return models.OrderDetail{}, err
	}
	defer rows.Close()

	items, err := pgx.CollectRows(
		rows,
		pgx.RowToStructByName[models.OrderItemDetail],
	)
	if err != nil {
		return models.OrderDetail{}, err
	}

	if items == nil {
		items = []models.OrderItemDetail{}
	}
	order.Items = items

	return order, nil
}

func NewOrderRepository(db *pgxpool.Pool) *OrderRepository {
	return &OrderRepository{db: db}
}