package main

import (
	"os"

	"github.com/gin-gonic/gin"
	con "github.com/hilmy07/stockflow/internal/di"
	routes "github.com/hilmy07/stockflow/internal/router"

	"github.com/joho/godotenv"
)

func main() {
	godotenv.Load()

	db, err := con.Connect()
	if err != nil {
		panic(err)
	}

	r := gin.Default()

	routes.SetupRoutes(r, db)

	port := os.Getenv("PORT")

	r.Run(":" + port)
}