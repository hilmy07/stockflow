package service

import (
	"context"
	"errors"
	"math"
	"strings"

	"github.com/hilmy07/stockflow/internal/models"
	"github.com/hilmy07/stockflow/internal/repository"
)

type ProductService struct {
	repo *repository.ProductRepository
}

func NewProductService(repo *repository.ProductRepository) *ProductService {
	return &ProductService{repo: repo}
}

func (s *ProductService) GetAllProduct() ([]models.ProductList, error) {
	return s.repo.GetAllProduct()
}

func (s *ProductService) GetProduct(ctx context.Context, filter models.ProductFilter) (models.PaginatedProductResponse, error) {
	if filter.Page < 1 {
		filter.Page = 1
	}
	if filter.Limit < 1 {
		filter.Limit = 10
	} else if filter.Limit > 100 {
		filter.Limit = 100 
	}

	products, totalData, err := s.repo.GetProduct(ctx, filter)
	if err != nil {
		return models.PaginatedProductResponse{}, err
	}

	totalPages := int(math.Ceil(float64(totalData) / float64(filter.Limit)))

	return models.PaginatedProductResponse{
		Data:       products,
		TotalData:  totalData,
		Page:       filter.Page,
		Limit:      filter.Limit,
		TotalPages: totalPages,
	}, nil
}

var (
	ErrSKURequired  = errors.New("sku is required")
	ErrNameRequired = errors.New("name is required")
	ErrInvalidPrice = errors.New("price must be an integer greater than or equal to 0")
)

func (s *ProductService) CreateProduct(ctx context.Context, req models.CreateProductRequest) (models.ProductList, error) {
	req.SKU = strings.TrimSpace(req.SKU)
	req.Name = strings.TrimSpace(req.Name)

	if req.SKU == "" {
		return models.ProductList{}, ErrSKURequired
	}
	if req.Name == "" {
		return models.ProductList{}, ErrNameRequired
	}
	if req.Price == nil || *req.Price < 0 {
		return models.ProductList{}, ErrInvalidPrice
	}

	return s.repo.CreateProduct(ctx, req)
}

func (s *ProductService) UpdateProduct(ctx context.Context, id int, req models.UpdateProductRequest) (models.ProductList, error) {
	req.SKU = strings.TrimSpace(req.SKU)
	req.Name = strings.TrimSpace(req.Name)

	if req.SKU == "" {
		return models.ProductList{}, ErrSKURequired
	}
	if req.Name == "" {
		return models.ProductList{}, ErrNameRequired
	}
	if req.Price == nil || *req.Price < 0 {
		return models.ProductList{}, ErrInvalidPrice
	}

	return s.repo.UpdateProduct(ctx, id, req)
}

func (s *ProductService) DeleteProduct(ctx context.Context, id int) error {
	return s.repo.DeleteProduct(ctx, id)
}

var (
	ErrInvalidMovementType = errors.New("type must be 'in' or 'out'")
	ErrInvalidQty          = errors.New("qty must be greater than 0")
)
func (s *ProductService) AdjustStock(ctx context.Context, productID int, req models.StockAdjustmentRequest) (models.StockAdjustmentResponse, error) {
	req.Type = strings.ToLower(strings.TrimSpace(req.Type))
	req.Note = strings.TrimSpace(req.Note)

	if req.Type != "in" && req.Type != "out" {
		return models.StockAdjustmentResponse{}, ErrInvalidMovementType
	}
	if req.Qty <= 0 {
		return models.StockAdjustmentResponse{}, ErrInvalidQty
	}

	return s.repo.AdjustStock(ctx, productID, req)
}

func (s *ProductService) GetProductMovements(ctx context.Context, productID int) ([]models.StockMovement, error) {
	return s.repo.GetProductMovements(ctx, productID)
}