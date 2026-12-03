package routes

import (
	"github.com/gin-gonic/gin"
	container "github.com/hilmy07/stockflow/internal/di"
	"github.com/jackc/pgx/v5/pgxpool"

	_ "github.com/hilmy07/stockflow/docs"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
)

func SetupRoutes(r *gin.Engine, db *pgxpool.Pool) {
	c := container.NewContainer(db)

	productHandler := c.ProductHandler()
	orderHandler := c.OrderHandler()

	api := r.Group("/api")
	{
		api.GET("/products", productHandler.GetProduct)
		api.POST("/products", productHandler.CreateProduct)
		api.PUT("/products/:id", productHandler.UpdateProduct)
		api.DELETE("/products/:id", productHandler.DeleteProduct)
		api.POST("/products/:id/stock", productHandler.AdjustStock)
		api.GET("/products/:id/movements", productHandler.GetProductMovements)

		api.POST("/orders", orderHandler.CreateOrder)
		api.POST("/orders/:id/cancel", orderHandler.CancelOrder)
		api.GET("/orders/:id", orderHandler.GetOrderByID)

		api.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))
	}

}