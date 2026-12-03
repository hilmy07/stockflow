import type {
  AdjustStockPayload,
  CreateOrderPayload,
  CreateProductPayload,
  Order,
  Product,
  ProductListResponse,
  StockMovement,
  UpdateProductPayload,
} from "../types/api";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

export class ApiError extends Error {
  status: number;
  code?: string;
  sku?: string;
  available?: number;

  constructor(
    message: string,
    status: number,
    details?: { code?: string; sku?: string; available?: number },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = details?.code;
    this.sku = details?.sku;
    this.available = details?.available;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let body: Record<string, unknown> | null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    // Handle format error spesifik: { error: { code: "INSUFFICIENT_STOCK", sku: "...", available: n } }
    if (body && typeof body.error === "object" && body.error !== null) {
      const errObj = body.error as {
        code?: string;
        sku?: string;
        available?: number;
      };
      throw new ApiError(
        errObj.code ?? `Request failed (${response.status})`,
        response.status,
        {
          code: errObj.code,
          sku: errObj.sku,
          available: errObj.available,
        },
      );
    }

    // Handle format error umum: { success: false, message: "...", error: "..." }
    const msg =
      (typeof body?.error === "string" && body.error) ||
      (typeof body?.message === "string" && body.message) ||
      `Request failed with status ${response.status}`;

    throw new ApiError(msg, response.status);
  }

  return body as T;
}

export const apiClient = {
  // Products
  getProducts(params?: { search?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    return request<ProductListResponse>(`/products${qs ? `?${qs}` : ""}`);
  },

  createProduct(payload: CreateProductPayload) {
    return request<{ success: boolean; data: Product }>("/products", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateProduct(id: number, payload: UpdateProductPayload) {
    return request<{ success: boolean; data: Product }>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteProduct(id: number) {
    return request<void>(`/products/${id}`, {
      method: "DELETE",
    });
  },

  adjustStock(id: number, payload: AdjustStockPayload) {
    return request<{ success: boolean; data: unknown }>(
      `/products/${id}/stock`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  getProductMovements(id: number) {
    return request<{ success: boolean; data: StockMovement[] }>(
      `/products/${id}/movements`,
    );
  },

  // Orders
  createOrder(payload: CreateOrderPayload) {
    return request<{ success: boolean; data: Order }>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getOrderById(id: number) {
    return request<{ success: boolean; data: Order }>(`/orders/${id}`);
  },

  cancelOrder(id: number) {
    return request<{ success: boolean; data: Order }>(`/orders/${id}/cancel`, {
      method: "POST",
    });
  },
};
