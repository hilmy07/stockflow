package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/hilmy07/stockflow/internal/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ProductRepository struct {
	db *pgxpool.Pool
}

func (r *ProductRepository) GetAllProduct() ([]models.ProductList, error) {
    rows, err := r.db.Query(context.Background(), `
        SELECT
            id,
            sku,
            name,
            price,
            stock,
            is_active,
            created_at
        FROM products
        ORDER BY id ASC
    `)
    if err != nil {
        return nil, err
    }
    defer rows.Close()

    products, err := pgx.CollectRows(
        rows,
        pgx.RowToStructByName[models.ProductList],
    )
    if err != nil {
        return nil, err
    }

    return products, nil
}

func (r *ProductRepository) GetProduct(ctx context.Context, filter models.ProductFilter) ([]models.ProductList, int, error) {
	// Set default jika page/limit tidak valid
	if filter.Page < 1 {
		filter.Page = 1
	}
	if filter.Limit < 1 {
		filter.Limit = 10
	}

	offset := (filter.Page - 1) * filter.Limit
	searchPattern := "%" + filter.Search + "%"

	// 1. Hitung total data sesuai filter pencarian
	var totalData int
	countQuery := `
		SELECT COUNT(*)
		FROM products
		WHERE ($1 = '' OR name ILIKE $2 OR sku ILIKE $2)
	`
	err := r.db.QueryRow(ctx, countQuery, filter.Search, searchPattern).Scan(&totalData)
	if err != nil {
		return nil, 0, err
	}

	// 2. Ambil data dengan pagination
	dataQuery := `
		SELECT
			p.id,
			p.sku,
			p.name,
			p.price,
			p.stock,
			p.is_active,
			p.created_at,
			(
				SELECT MAX(sm.created_at)
				FROM stock_movements sm
				WHERE sm.product_id = p.id
			) AS last_movement_at
		FROM products p
		WHERE ($1 = '' OR p.name ILIKE $2 OR p.sku ILIKE $2)
		ORDER BY p.id ASC
		LIMIT $3 OFFSET $4
	`
	rows, err := r.db.Query(ctx, dataQuery, filter.Search, searchPattern, filter.Limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	products, err := pgx.CollectRows(
		rows,
		pgx.RowToStructByName[models.ProductList],
	)
	if err != nil {
		return nil, 0, err
	}

	// Pastikan slice kosong menjadi [] bukan null saat di-encode ke JSON
	if products == nil {
		products = []models.ProductList{}
	}

	return products, totalData, nil
}

var ErrDuplicateSKU = errors.New("sku already exists")
func (r *ProductRepository) CreateProduct(ctx context.Context, req models.CreateProductRequest) (models.ProductList, error) {
	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	var product models.ProductList
	query := `
		INSERT INTO products (sku, name, price, stock, is_active)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, sku, name, price, stock, is_active, created_at
	`

	err := r.db.QueryRow(ctx, query,
		req.SKU,
		req.Name,
		*req.Price,
		req.Stock,
		isActive,
	).Scan(
		&product.ID,
		&product.SKU,
		&product.Name,
		&product.Price,
		&product.Stock,
		&product.IsActive,
		&product.CreatedAt,
	)

	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return models.ProductList{}, ErrDuplicateSKU
		}
		return models.ProductList{}, err
	}

	return product, nil
}

var ErrProductNotFound = errors.New("product not found")
func (r *ProductRepository) UpdateProduct(ctx context.Context, id int, req models.UpdateProductRequest) (models.ProductList, error) {
	var product models.ProductList
	query := `
		UPDATE products
		SET
			sku = $1,
			name = $2,
			price = $3,
			stock = COALESCE($4, stock),
			is_active = COALESCE($5, is_active)
		WHERE id = $6
		RETURNING id, sku, name, price, stock, is_active, created_at
	`

	err := r.db.QueryRow(ctx, query,
		req.SKU,
		req.Name,
		*req.Price,
		req.Stock,
		req.IsActive,
		id,
	).Scan(
		&product.ID,
		&product.SKU,
		&product.Name,
		&product.Price,
		&product.Stock,
		&product.IsActive,
		&product.CreatedAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.ProductList{}, ErrProductNotFound
		}
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return models.ProductList{}, ErrDuplicateSKU
		}
		return models.ProductList{}, err
	}

	return product, nil
}

var ErrProductHasHistory = errors.New("product has movement history")
func (r *ProductRepository) DeleteProduct(ctx context.Context, id int) error {
	// 1. Cek apakah produk memiliki riwayat di tabel stock_movements
	var hasHistory bool
	checkHistoryQuery := `
		SELECT EXISTS (
			SELECT 1
			FROM stock_movements
			WHERE product_id = $1
		)
	`
	if err := r.db.QueryRow(ctx, checkHistoryQuery, id).Scan(&hasHistory); err != nil {
		return err
	}

	if hasHistory {
		return ErrProductHasHistory
	}

	// 2. Hapus produk jika tidak memiliki history
	cmdTag, err := r.db.Exec(ctx, `DELETE FROM products WHERE id = $1`, id)
	if err != nil {
		// Pengaman tambahan jika DB melempar foreign key violation (23503)
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23503" {
			return ErrProductHasHistory
		}
		return err
	}

	if cmdTag.RowsAffected() == 0 {
		return ErrProductNotFound
	}

	return nil
}

type InsufficientStockError struct {
	Available int
}

func (e *InsufficientStockError) Error() string {
	return fmt.Sprintf("insufficient stock: available %d", e.Available)
}

func (r *ProductRepository) AdjustStock(ctx context.Context, productID int, req models.StockAdjustmentRequest) (models.StockAdjustmentResponse, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return models.StockAdjustmentResponse{}, err
	}
	defer tx.Rollback(ctx)

	// 1. Kunci baris produk (FOR UPDATE) dan baca stok saat ini
	var product models.ProductList
	selectQuery := `
		SELECT id, sku, name, price, stock, is_active, created_at
		FROM products
		WHERE id = $1
		FOR UPDATE
	`
	err = tx.QueryRow(ctx, selectQuery, productID).Scan(
		&product.ID,
		&product.SKU,
		&product.Name,
		&product.Price,
		&product.Stock,
		&product.IsActive,
		&product.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.StockAdjustmentResponse{}, ErrProductNotFound
		}
		return models.StockAdjustmentResponse{}, err
	}

	// 2. Hitung stok baru & validasi overdraw menggunakan tagged switch
	newStock := product.Stock
	switch req.Type {
	case "in":
		newStock += req.Qty
	case "out":
		if req.Qty > product.Stock {
			return models.StockAdjustmentResponse{}, &InsufficientStockError{
				Available: product.Stock,
			}
		}
		newStock -= req.Qty
	default:
		return models.StockAdjustmentResponse{}, fmt.Errorf("invalid movement type: %s", req.Type)
	}

	// 3. Update kolom stock pada tabel products
	updateQuery := `
		UPDATE products
		SET stock = $1
		WHERE id = $2
		RETURNING stock
	`
	if err := tx.QueryRow(ctx, updateQuery, newStock, productID).Scan(&product.Stock); err != nil {
		return models.StockAdjustmentResponse{}, err
	}

	// 4. Insert baris riwayat ke tabel stock_movements
	var notePtr *string
	if trimmedNote := strings.TrimSpace(req.Note); trimmedNote != "" {
		notePtr = &trimmedNote
	}

	var movement models.StockMovement
	insertMovementQuery := `
		INSERT INTO stock_movements (product_id, type, qty, note)
		VALUES ($1, $2, $3, $4)
		RETURNING id, product_id, type, qty, note, created_at
	`
	err = tx.QueryRow(ctx, insertMovementQuery,
		productID,
		req.Type,
		req.Qty,
		notePtr,
	).Scan(
		&movement.ID,
		&movement.ProductID,
		&movement.Type,
		&movement.Qty,
		&movement.Note,
		&movement.CreatedAt,
	)
	if err != nil {
		return models.StockAdjustmentResponse{}, err
	}

	// 5. Commit transaksi
	if err := tx.Commit(ctx); err != nil {
		return models.StockAdjustmentResponse{}, err
	}

	return models.StockAdjustmentResponse{
		Product:  product,
		Movement: movement,
	}, nil
}

func (r *ProductRepository) GetProductMovements(ctx context.Context, productID int) ([]models.StockMovement, error) {
	// 1. Pastikan produk ada di tabel products
	var exists bool
	err := r.db.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM products WHERE id = $1)`, productID).Scan(&exists)
	if err != nil {
		return nil, err
	}
	if !exists {
		return nil, ErrProductNotFound
	}

	// 2. Ambil riwayat pergerakan stok dari yang paling baru
	rows, err := r.db.Query(ctx, `
		SELECT
			id,
			product_id,
			type,
			qty,
			note,
			created_at
		FROM stock_movements
		WHERE product_id = $1
		ORDER BY created_at DESC, id DESC
	`, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	movements, err := pgx.CollectRows(
		rows,
		pgx.RowToStructByName[models.StockMovement],
	)
	if err != nil {
		return nil, err
	}

	// Pastikan slice kosong menjadi [] bukan null saat di-encode ke JSON
	if movements == nil {
		movements = []models.StockMovement{}
	}

	return movements, nil
}

func NewProductRepository(db *pgxpool.Pool) *ProductRepository {
	return &ProductRepository{db: db}
}