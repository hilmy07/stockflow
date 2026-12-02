package service

import (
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
