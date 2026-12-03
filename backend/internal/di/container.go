package container

import (
	"context"
	"fmt"
	"os"

	"github.com/hilmy07/stockflow/internal/handlers"
	"github.com/hilmy07/stockflow/internal/repository"
	"github.com/hilmy07/stockflow/internal/service"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Container struct {
	db *pgxpool.Pool

	productRepo    *repository.ProductRepository
	productService *service.ProductService
	productHandler *handlers.ProductHandler

	orderRepo    *repository.OrderRepository
	orderService *service.OrderService
	orderHandler *handlers.OrderHandler
}

func Connect() (*pgxpool.Pool, error) {

	dsn := fmt.Sprintf(
		"postgres://%s:%s@%s:%s/%s?sslmode=%s",
		os.Getenv("PGUSER"),
		os.Getenv("PGPASSWORD"),
		os.Getenv("PGHOST"),
		os.Getenv("PGPORT"),
		os.Getenv("PGDATABASE"),
		os.Getenv("PGSSLMODE"),
	)

	conn, err := pgxpool.New(context.Background(), dsn)

	if err != nil {
		return nil, err
	}

	return conn, nil
}

func NewContainer(db *pgxpool.Pool) *Container {
	c := Container{
		db: db,
	}

	c.init()
	return &c
}

func (c *Container) init() {
	// Initialize your dependencies here
	c.productRepo = repository.NewProductRepository(c.db)
	c.productService = service.NewProductService(c.productRepo)
	c.productHandler = handlers.NewProductHandler(c.productService)

	c.orderRepo = repository.NewOrderRepository(c.db)
	c.orderService = service.NewOrderService(c.orderRepo)
	c.orderHandler = handlers.NewOrderHandler(c.orderService)
}

func (c *Container) ProductHandler() *handlers.ProductHandler {
	return c.productHandler
}

func (c *Container) OrderHandler() *handlers.OrderHandler {
	return c.orderHandler
}
