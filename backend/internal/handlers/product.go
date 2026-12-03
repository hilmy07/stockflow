package handlers

import (
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/hilmy07/stockflow/internal/models"
	"github.com/hilmy07/stockflow/internal/repository"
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

// GetProduct godoc
// @Summary      List of All Products
// @Description  Retrieving a list of products with search (SKU or name) and pagination support
// @Tags         Products
// @Accept       json
// @Produce      json
// @Param        search  query     string  false  "Search by SKU or product name (case-insensitive)"
// @Param        page    query     int     false  "Page number" default(1)
// @Param        limit   query     int     false  "Number of items per page" default(10)
// @Success      200     {object}  map[string]interface{}
// @Failure      500     {object}  map[string]interface{}
// @Router       /products [get]
func (h *ProductHandler) GetProduct(ctx *gin.Context) {
	search := strings.TrimSpace(ctx.Query("search"))

	page, err := strconv.Atoi(ctx.DefaultQuery("page", "1"))
	if err != nil || page < 1 {
		page = 1
	}

	limit, err := strconv.Atoi(ctx.DefaultQuery("limit", "10"))
	if err != nil || limit < 1 {
		limit = 10
	}

	filter := models.ProductFilter{
		Search: search,
		Page:   page,
		Limit:  limit,
	}

	result, err := h.service.GetProduct(ctx.Request.Context(), filter)
	if err != nil {
		log.Println("ERROR GetProduct:", err)

		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed get products",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    result.Data,
		"meta": gin.H{
			"total_data":  result.TotalData,
			"page":        result.Page,
			"limit":       result.Limit,
			"total_pages": result.TotalPages,
		},
	})
}

// CreateProduct godoc
// @Summary      Create New Product
// @Description  Adding a new product with validation for required and unique SKU, required name, and price >= 0
// @Tags         Products
// @Accept       json
// @Produce      json
// @Param        request  body      models.CreateProductRequest  true  "New Product Payload"
// @Success      201      {object}  map[string]interface{}
// @Failure      400      {object}  map[string]interface{}
// @Failure      409      {object}  map[string]interface{}
// @Failure      500      {object}  map[string]interface{}
// @Router       /products [post]
func (h *ProductHandler) CreateProduct(ctx *gin.Context) {
	var req models.CreateProductRequest

	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "validation error",
			"error":   err.Error(),
		})
		return
	}

	product, err := h.service.CreateProduct(ctx.Request.Context(), req)
	if err != nil {
		if errors.Is(err, repository.ErrDuplicateSKU) {
			ctx.JSON(http.StatusConflict, gin.H{
				"success": false,
				"message": "sku already exists",
				"error":   err.Error(),
			})
			return
		}

		if errors.Is(err, service.ErrSKURequired) ||
			errors.Is(err, service.ErrNameRequired) ||
			errors.Is(err, service.ErrInvalidPrice) {
			ctx.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": "validation error",
				"error":   err.Error(),
			})
			return
		}

		log.Println("ERROR CreateProduct:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed create product",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "product created",
		"data":    product,
	})
}

// UpdateProduct godoc
// @Summary      Update Product Data
// @Description  Updating product data by ID; returns 404 if product is not found
// @Tags         Products
// @Accept       json
// @Produce      json
// @Param        id       path      int                          true  "Product ID"
// @Param        request  body      models.UpdateProductRequest  true  "Update Product Payload"
// @Success      200      {object}  map[string]interface{}
// @Failure      400      {object}  map[string]interface{}
// @Failure      404      {object}  map[string]interface{}
// @Failure      409      {object}  map[string]interface{}
// @Failure      500      {object}  map[string]interface{}
// @Router       /products/{id} [put]
func (h *ProductHandler) UpdateProduct(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil || id < 1 {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid product id",
		})
		return
	}

	var req models.UpdateProductRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "validation error",
			"error":   err.Error(),
		})
		return
	}

	product, err := h.service.UpdateProduct(ctx.Request.Context(), id, req)
	if err != nil {
		if errors.Is(err, repository.ErrProductNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "product not found",
			})
			return
		}

		if errors.Is(err, repository.ErrDuplicateSKU) {
			ctx.JSON(http.StatusConflict, gin.H{
				"success": false,
				"message": "sku already exists",
				"error":   err.Error(),
			})
			return
		}

		if errors.Is(err, service.ErrSKURequired) ||
			errors.Is(err, service.ErrNameRequired) ||
			errors.Is(err, service.ErrInvalidPrice) {
			ctx.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": "validation error",
				"error":   err.Error(),
			})
			return
		}

		log.Println("ERROR UpdateProduct:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed update product",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "product updated",
		"data":    product,
	})
}

// DeleteProduct godoc
// @Summary      Delete Product
// @Description  Deleting a product by ID; returns 409 PRODUCT_HAS_HISTORY if the product already has stock history
// @Tags         Products
// @Accept       json
// @Produce      json
// @Param        id   path  int  true  "Product ID"
// @Success      204  "No Content"
// @Failure      400  {object}  map[string]interface{}
// @Failure      404  {object}  map[string]interface{}
// @Failure      409  {object}  map[string]interface{}
// @Failure      500  {object}  map[string]interface{}
// @Router       /products/{id} [delete]
func (h *ProductHandler) DeleteProduct(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil || id < 1 {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid product id",
		})
		return
	}

	err = h.service.DeleteProduct(ctx.Request.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrProductHasHistory) {
			ctx.JSON(http.StatusConflict, gin.H{
				"error": gin.H{
					"code": "PRODUCT_HAS_HISTORY",
				},
			})
			return
		}

		if errors.Is(err, repository.ErrProductNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "product not found",
			})
			return
		}

		log.Println("ERROR DeleteProduct:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed delete product",
			"error":   err.Error(),
		})
		return
	}

	ctx.Status(http.StatusNoContent)
}

// AdjustStock godoc
// @Summary      Adjust Product Stock (In / Out)
// @Description  Adding or reducing product stock and recording the movement in a single transaction; returns 409 INSUFFICIENT_STOCK if stock is not sufficient
// @Tags         Products
// @Accept       json
// @Produce      json
// @Param        id       path      int                            true  "Product ID"
// @Param        request  body      models.StockAdjustmentRequest  true  "Payload Penyesuaian Stok"
// @Success      201      {object}  map[string]interface{}
// @Failure      400      {object}  map[string]interface{}
// @Failure      404      {object}  map[string]interface{}
// @Failure      409      {object}  map[string]interface{}
// @Failure      500      {object}  map[string]interface{}
// @Router       /products/{id}/stock [post]
func (h *ProductHandler) AdjustStock(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil || id < 1 {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid product id",
		})
		return
	}

	var req models.StockAdjustmentRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "validation error",
			"error":   err.Error(),
		})
		return
	}

	result, err := h.service.AdjustStock(ctx.Request.Context(), id, req)
	if err != nil {
		var insufficientErr *repository.InsufficientStockError
		if errors.As(err, &insufficientErr) {
			ctx.JSON(http.StatusConflict, gin.H{
				"error": gin.H{
					"code":      "INSUFFICIENT_STOCK",
					"available": insufficientErr.Available,
				},
			})
			return
		}

		if errors.Is(err, repository.ErrProductNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "product not found",
			})
			return
		}

		if errors.Is(err, service.ErrInvalidMovementType) || errors.Is(err, service.ErrInvalidQty) {
			ctx.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": "validation error",
				"error":   err.Error(),
			})
			return
		}

		log.Println("ERROR AdjustStock:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed adjust stock",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "stock adjusted",
		"data":    result,
	})
}

// GetProductMovements godoc
// @Summary      Product Stock Movement History
// @Description  Fetching the history of stock inflows/outflows for a specific product, sorted by the most recent
// @Tags         Products
// @Accept       json
// @Produce      json
// @Param        id   path      int  true  "Product ID"
// @Success      200  {object}  map[string]interface{}
// @Failure      400  {object}  map[string]interface{}
// @Failure      404  {object}  map[string]interface{}
// @Failure      500  {object}  map[string]interface{}
// @Router       /products/{id}/movements [get]
func (h *ProductHandler) GetProductMovements(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil || id < 1 {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid product id",
		})
		return
	}

	movements, err := h.service.GetProductMovements(ctx.Request.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrProductNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "product not found",
			})
			return
		}

		log.Println("ERROR GetProductMovements:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed get product movements",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    movements,
	})
}