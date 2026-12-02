package handlers

import (
	"log"

	"github.com/gin-gonic/gin"
	"github.com/hilmy07/stockflow/internal/service"
)

type ProductHandler struct {
	service *service.ProductService
}

func NewProductHandler(service *service.ProductService) *ProductHandler {
	return &ProductHandler{service: service}
}
func (h *ProductHandler) GetAllProduct(ctx *gin.Context) {
	products, err := h.service.GetAllProduct()

	if err != nil {
		log.Println("ERROR GetAllProduct:", err)

		ctx.JSON(500, gin.H{
			"success": false,
			"message": "failed get all products",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(200, gin.H{
		"success": true,
		"data": products,
	})
}