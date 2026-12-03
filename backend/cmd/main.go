package main

import (
	"os"

	"github.com/gin-gonic/gin"
	con "github.com/hilmy07/stockflow/internal/di"
	"github.com/hilmy07/stockflow/internal/middleware"
	routes "github.com/hilmy07/stockflow/internal/router"

	"github.com/joho/godotenv"
)

// @title           Stockflow API
// @version         1.0
// @description     API documentation for the Stockflow inventory and order management system.
// @host            localhost:8000
// @BasePath        /api
func main() {
	godotenv.Load()

	db, err := con.Connect()
	if err != nil {
		panic(err)
	}

	r := gin.Default()

	r.Use(middleware.CORS())

	routes.SetupRoutes(r, db)

	port := os.Getenv("PORT")

	r.Run(":" + port)
}