package handlers

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/hilmy07/stockflow/internal/models"
	"github.com/hilmy07/stockflow/internal/repository"
	"github.com/hilmy07/stockflow/internal/service"
)

type OrderHandler struct {
	service *service.OrderService
}

func NewOrderHandler(service *service.OrderService) *OrderHandler {
	return &OrderHandler{service: service}
}

// CancelOrder godoc
// @Summary      Cancel Sales Order
// @Description  Cancelling an order, returning product stock, recording incoming movement, and returning 409 if already cancelled previously
// @Tags         Orders
// @Accept       json
// @Produce      json
// @Param        id   path      int  true  "Order ID"
// @Success      200  {object}  map[string]interface{}
// @Failure      400  {object}  map[string]interface{}
// @Failure      404  {object}  map[string]interface{}
// @Failure      409  {object}  map[string]interface{}
// @Failure      500  {object}  map[string]interface{}
// @Router       /orders/{id}/cancel [post]
func (h *OrderHandler) CancelOrder(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil || id < 1 {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid order id",
		})
		return
	}

	order, err := h.service.CancelOrder(ctx.Request.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrOrderAlreadyCancelled) {
			ctx.JSON(http.StatusConflict, gin.H{
				"error": gin.H{
					"code": "ORDER_ALREADY_CANCELLED",
				},
			})
			return
		}

		if errors.Is(err, repository.ErrOrderNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "order not found",
			})
			return
		}

		log.Println("ERROR CancelOrder:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed cancel order",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "order cancelled",
		"data":    order,
	})
}

// CreateOrder godoc
// @Summary      Create New Sales Order
// @Description  Creating a new order, calculating the total price on the server, reducing product stock, and recording the outgoing movement
// @Tags         Orders
// @Accept       json
// @Produce      json
// @Param        request  body      models.CreateOrderRequest  true  "New Order Payload"
// @Success      201      {object}  map[string]interface{}
// @Failure      400      {object}  map[string]interface{}
// @Failure      404      {object}  map[string]interface{}
// @Failure      409      {object}  map[string]interface{}
// @Failure      500      {object}  map[string]interface{}
// @Router       /orders [post]
func (h *OrderHandler) CreateOrder(ctx *gin.Context) {
	var req models.CreateOrderRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "validation error",
			"error":   err.Error(),
		})
		return
	}

	order, err := h.service.CreateOrder(ctx.Request.Context(), req)
	if err != nil {
		var insufficientErr *repository.OrderInsufficientStockError
		if errors.As(err, &insufficientErr) {
			ctx.JSON(http.StatusConflict, gin.H{
				"error": gin.H{
					"code":      "INSUFFICIENT_STOCK",
					"sku":       insufficientErr.SKU,
					"available": insufficientErr.Available,
				},
			})
			return
		}

		if errors.Is(err, repository.ErrProductNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": err.Error(),
			})
			return
		}

		if errors.Is(err, repository.ErrProductInactive) ||
			errors.Is(err, service.ErrCustomerRequired) ||
			errors.Is(err, service.ErrItemsRequired) ||
			errors.Is(err, service.ErrSKURequired) ||
			errors.Is(err, service.ErrInvalidQty) {
			ctx.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": "validation error",
				"error":   err.Error(),
			})
			return
		}

		log.Println("ERROR CreateOrder:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed create order",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "order created",
		"data":    order,
	})
}

// GetOrderByID godoc
// @Summary      Get Sales Order Detail
// @Description  Fetching order information along with the list of items, status, and total price
// @Tags         Orders
// @Accept       json
// @Produce      json
// @Param        id   path      int  true  "Order ID"
// @Success      200  {object}  map[string]interface{}
// @Failure      400  {object}  map[string]interface{}
// @Failure      404  {object}  map[string]interface{}
// @Failure      500  {object}  map[string]interface{}
// @Router       /orders/{id} [get]
func (h *OrderHandler) GetOrderByID(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil || id < 1 {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid order id",
		})
		return
	}

	order, err := h.service.GetOrderByID(ctx.Request.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrOrderNotFound) {
			ctx.JSON(http.StatusNotFound, gin.H{
				"success": false,
				"message": "order not found",
			})
			return
		}

		log.Println("ERROR GetOrderByID:", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "failed get order detail",
			"error":   err.Error(),
		})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    order,
	})
}

