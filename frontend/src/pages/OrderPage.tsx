import { useState, useEffect } from "react";
import { apiClient } from "../types/client";
import type { Order, Product } from "../types/api";
import { formatRupiah } from "../utils/format";
import { CreateOrderModal } from "../components/ProductPage/CreateOrderModal";
import { OrderDetailModal } from "../components/OrderPage/OrderDetailModal";

const RECENT_ORDERS_KEY = "stockflow_recent_orders";

function OrderPage() {
  const [orderIdInput, setOrderIdInput] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const [recentOrders, setRecentOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_ORDERS_KEY);
      return saved ? (JSON.parse(saved) as Order[]) : [];
    } catch {
      return [];
    }
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(recentOrders));
    } catch {
      // ignore
    }
  }, [recentOrders]);

  const fetchProductsForOrder = () => {
    apiClient
      .getProducts({ page: 1, limit: 1000 })
      .then((res) => setProducts(res.data ?? []))
      .catch(() => {});
  };

  useEffect(() => {
    fetchProductsForOrder();
  }, []);

  const upsertRecentOrder = (order: Order) => {
    setRecentOrders((prev) => [
      order,
      ...prev.filter((o) => o.id !== order.id),
    ]);
  };

  const handleLookupOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);

    const parsedId = Number(orderIdInput.trim());
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      setLookupError("Masukkan Order ID yang valid (angka bulat > 0).");
      return;
    }

    setSelectedOrderId(parsedId);
    setOrderIdInput("");
  };

  const totalOrdersCount = recentOrders.length;
  const activeOrdersCount = recentOrders.filter(
    (o) => o.status === "CREATED",
  ).length;
  const cancelledOrdersCount = recentOrders.filter(
    (o) => o.status === "CANCELLED",
  ).length;
  const totalRevenue = recentOrders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <>
      <main>
        <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 selection:bg-blue-100 selection:text-blue-700 overflow-x-hidden pt-24 lg:pt-16">
          <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  Sales Orders
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Make new orders, track details by Order ID, or cancel orders.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateOrderOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 active:scale-[0.99] rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <span>+</span>
                <span>Create Order</span>
              </button>
            </div>

            {/* Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-6 sm:mb-8">
              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-medium text-slate-500 mb-2">
                  Tracked Orders
                </h2>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {totalOrdersCount}
                </p>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-medium text-slate-500 mb-2">
                  Active (CREATED)
                </h2>
                <p className="text-2xl sm:text-3xl font-bold text-emerald-600">
                  {activeOrdersCount}
                </p>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-medium text-slate-500 mb-2">
                  Cancelled
                </h2>
                <p className="text-2xl sm:text-3xl font-bold text-slate-600">
                  {cancelledOrdersCount}
                </p>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-medium text-slate-500 mb-2">
                  Active Order Value
                </h2>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {formatRupiah(totalRevenue)}
                </p>
              </div>
            </section>

            {/* Order Lookup Card */}
            <section className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 mb-6 sm:mb-8">
              <h2 className="text-base font-bold text-slate-900 mb-1">
                Find Order Detail by ID
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mb-4">
                Input the order ID number to open the detail and manage
                cancellation status.
              </p>

              <form
                onSubmit={handleLookupOrder}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-lg"
              >
                <input
                  type="number"
                  min={1}
                  value={orderIdInput}
                  onChange={(e) => setOrderIdInput(e.target.value)}
                  placeholder="Ex: 1"
                  className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  View Order Detail
                </button>
              </form>

              {lookupError && (
                <p className="mt-3 text-xs sm:text-sm font-medium text-red-600">
                  {lookupError}
                </p>
              )}
            </section>

            {/* Recent Orders Table */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Recent Orders
                </h2>
                {recentOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRecentOrders([])}
                    className="text-xs font-medium text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    Clear List
                  </button>
                )}
              </div>

              {recentOrders.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No order history in this list yet.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Klik <span className="font-semibold">+ Create Order</span>{" "}
                    or search for an Order ID above to open the order detail.
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile View (< md) */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {recentOrders.map((order) => (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className="p-4 space-y-2.5 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900">
                            Order #{order.id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              order.status === "CANCELLED"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span>Customer: {order.customer}</span>
                          <span>{order.items?.length ?? 0} item(s)</span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-sm font-bold text-slate-900">
                            {formatRupiah(order.total)}
                          </span>
                          <span className="text-xs font-semibold text-teal-600">
                            View Detail
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table (>= md) */}
                  <div className="hidden md:block w-full">
                    <table className="w-full table-fixed text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                          <th className="w-[14%] py-3.5 px-5">Order ID</th>
                          <th className="w-[24%] py-3.5 px-5">Customer</th>
                          <th className="w-[14%] py-3.5 px-5">Items</th>
                          <th className="w-[18%] py-3.5 px-5">Total</th>
                          <th className="w-[15%] py-3.5 px-5">Status</th>
                          <th className="w-[15%] py-3.5 px-5 text-right">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {recentOrders.map((order) => (
                          <tr
                            key={order.id}
                            onClick={() => setSelectedOrderId(order.id)}
                            className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                          >
                            <td className="py-3.5 px-5 font-bold text-slate-900">
                              #{order.id}
                            </td>
                            <td className="py-3.5 px-5 font-medium text-slate-800 truncate">
                              {order.customer}
                            </td>
                            <td className="py-3.5 px-5 text-slate-600">
                              {order.items?.length ?? 0} item(s)
                            </td>
                            <td className="py-3.5 px-5 font-semibold text-slate-900">
                              {formatRupiah(order.total)}
                            </td>
                            <td className="py-3.5 px-5">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  order.status === "CANCELLED"
                                    ? "bg-red-50 text-red-700 border border-red-200"
                                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                }`}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedOrderId(order.id);
                                }}
                                className="text-xs lg:text-sm font-semibold text-teal-600 hover:text-teal-800 cursor-pointer"
                              >
                                View Detail
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </div>

          {/* Modal Create Order */}
          <CreateOrderModal
            key={
              isCreateOrderOpen ? "create-order-open" : "create-order-closed"
            }
            isOpen={isCreateOrderOpen}
            onClose={() => setIsCreateOrderOpen(false)}
            products={products}
            onSubmit={async (payload) => {
              const res = await apiClient.createOrder(payload);
              upsertRecentOrder(res.data);
              fetchProductsForOrder();
              return res.data;
            }}
            onViewOrderDetail={(orderId) => setSelectedOrderId(orderId)}
          />

          {/* Modal Order Detail & Cancel */}
          <OrderDetailModal
            key={
              selectedOrderId
                ? `order-detail-${selectedOrderId}`
                : "order-closed"
            }
            orderId={selectedOrderId}
            onClose={() => setSelectedOrderId(null)}
            onOrderUpdated={(updated) => {
              upsertRecentOrder(updated);
              fetchProductsForOrder();
            }}
          />
        </div>
      </main>
    </>
  );
}

export default OrderPage;
