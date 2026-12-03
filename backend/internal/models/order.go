package models

import "time"

type Order struct {
	ID          int        `json:"id"`
	Customer    string     `json:"customer"`
	Status      string     `json:"status"`
	Total       int        `json:"total"`
	CreatedAt   time.Time  `json:"created_at"`
	CancelledAt *time.Time `json:"cancelled_at"`
}

type OrderItem struct {
	SKU string `json:"sku"`
	Qty int    `json:"qty"`
}

type CreateOrderItemRequest struct {
	SKU string `json:"sku" binding:"required"`
	Qty int    `json:"qty" binding:"required,gt=0"`
}

type CreateOrderRequest struct {
	Customer string                   `json:"customer" binding:"required"`
	Items    []CreateOrderItemRequest `json:"items" binding:"required,min=1,dive"`
}

type OrderItemDetail struct {
	ID        int    `json:"id"`
	OrderID   int    `json:"order_id"`
	SKU       string `json:"sku"`
	Qty       int    `json:"qty"`
	UnitPrice int    `json:"unit_price"`
}

type OrderDetail struct {
	ID          int               `json:"id"`
	Customer    string            `json:"customer"`
	Status      string            `json:"status"`
	Total       int               `json:"total"`
	CreatedAt   time.Time         `json:"created_at"`
	CancelledAt *time.Time        `json:"cancelled_at"`
	Items       []OrderItemDetail `json:"items"`
}