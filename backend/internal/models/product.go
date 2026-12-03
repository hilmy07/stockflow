package models

import "time"

type ProductList struct {
    ID        int       `db:"id" json:"id"`
    SKU       string    `db:"sku" json:"sku"`
    Name      string    `db:"name" json:"name"`
    Price     int       `db:"price" json:"price"`
    Stock     int       `db:"stock" json:"stock"`
    IsActive  bool      `db:"is_active" json:"is_active"`
    CreatedAt time.Time `db:"created_at" json:"created_at"`
	LastMovementAt *time.Time `db:"last_movement_at" json:"last_movement_at"`
}

type ProductFilter struct {
	Search string
	Page   int
	Limit  int
}

type PaginatedProductResponse struct {
	Data       []ProductList `json:"data"`
	TotalData  int           `json:"total_data"`
	Page       int           `json:"page"`
	Limit      int           `json:"limit"`
	TotalPages int           `json:"total_pages"`
}

type CreateProductRequest struct {
	SKU      string `json:"sku" binding:"required"`
	Name     string `json:"name" binding:"required"`
	Price    *int   `json:"price" binding:"required,gte=0"`
	Stock    int    `json:"stock" binding:"gte=0"`
	IsActive *bool  `json:"is_active"`
}

type UpdateProductRequest struct {
	SKU      string `json:"sku" binding:"required"`
	Name     string `json:"name" binding:"required"`
	Price    *int   `json:"price" binding:"required,gte=0"`
	Stock    *int   `json:"stock" binding:"omitempty,gte=0"`
	IsActive *bool  `json:"is_active"`
}

type StockAdjustmentRequest struct {
	Type string `json:"type" binding:"required,oneof=in out"`
	Qty  int    `json:"qty" binding:"required,gt=0"`
	Note string `json:"note"`
}

type StockMovement struct {
	ID        int       `json:"id"`
	ProductID int       `json:"product_id"`
	Type      string    `json:"type"`
	Qty       int       `json:"qty"`
	Note      *string   `json:"note"`
	CreatedAt time.Time `json:"created_at"`
}

type StockAdjustmentResponse struct {
	Product  ProductList   `json:"product"`
	Movement StockMovement `json:"movement"`
}






