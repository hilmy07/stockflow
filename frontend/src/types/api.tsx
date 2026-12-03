export interface Product {
  id: number;
  sku: string;
  name: string;
  price: number;
  stock: number;
  is_active: boolean;
  last_movement_at: string | null;
  created_at?: string;
}

export interface ProductListResponse {
  success: boolean;
  data: Product[];
  meta: {
    total_data: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface StockMovement {
  id: number;
  product_id?: number;
  type: "in" | "out";
  qty: number;
  note: string;
  created_at: string;
}

export interface OrderItem {
  id?: number;
  sku: string;
  qty: number;
  unit_price: number;
}

export interface Order {
  id: number;
  customer: string;
  status: "CREATED" | "CANCELLED" | string;
  total: number;
  items: OrderItem[];
  created_at?: string;
}

export interface CreateProductPayload {
  sku: string;
  name: string;
  price: number;
  stock: number;
  is_active: boolean;
}

export interface UpdateProductPayload {
  sku: string;
  name: string;
  price: number;
  is_active: boolean;
}

export interface AdjustStockPayload {
  type: "in" | "out";
  qty: number;
  note: string;
}

export interface CreateOrderPayload {
  customer: string;
  items: Array<{
    sku: string;
    qty: number;
  }>;
}
