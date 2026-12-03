package service

import (
	"context"
	"errors"
	"strings"

	"github.com/hilmy07/stockflow/internal/models"
	"github.com/hilmy07/stockflow/internal/repository"
)

type OrderService struct {
	repo *repository.OrderRepository
}

func NewOrderService(repo *repository.OrderRepository) *OrderService {
	return &OrderService{repo: repo}
}

func (s *OrderService) CancelOrder(ctx context.Context, orderID int) (models.Order, error) {
	return s.repo.CancelOrder(ctx, orderID)
}

var (
	ErrCustomerRequired = errors.New("customer is required")
	ErrItemsRequired    = errors.New("items must contain at least 1 item")
)

func (s *OrderService) CreateOrder(ctx context.Context, req models.CreateOrderRequest) (models.OrderDetail, error) {
	req.Customer = strings.TrimSpace(req.Customer)
	if req.Customer == "" {
		return models.OrderDetail{}, ErrCustomerRequired
	}
	if len(req.Items) == 0 {
		return models.OrderDetail{}, ErrItemsRequired
	}

	// Gabungkan qty jika user mengirim SKU yang sama lebih dari satu baris
	mergedMap := make(map[string]int)
	var orderedSKUs []string

	for _, item := range req.Items {
		sku := strings.TrimSpace(item.SKU)
		if sku == "" {
			return models.OrderDetail{}, ErrSKURequired
		}
		if item.Qty <= 0 {
			return models.OrderDetail{}, ErrInvalidQty
		}
		if _, exists := mergedMap[sku]; !exists {
			orderedSKUs = append(orderedSKUs, sku)
		}
		mergedMap[sku] += item.Qty
	}

	mergedItems := make([]models.CreateOrderItemRequest, 0, len(orderedSKUs))
	for _, sku := range orderedSKUs {
		mergedItems = append(mergedItems, models.CreateOrderItemRequest{
			SKU: sku,
			Qty: mergedMap[sku],
		})
	}
	req.Items = mergedItems

	return s.repo.CreateOrder(ctx, req)
}

func (s *OrderService) GetOrderByID(ctx context.Context, orderID int) (models.OrderDetail, error) {
	return s.repo.GetOrderByID(ctx, orderID)
}