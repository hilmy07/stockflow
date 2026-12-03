import { useState, useEffect, useRef } from "react";
import { apiClient } from "../../types/client";
import type { Order } from "../../types/api";
import { formatRupiah } from "../../utils/format";

interface OrderDetailModalProps {
  orderId: number | null;
  onClose: () => void;
  onOrderUpdated?: (updatedOrder: Order) => void;
}

export function OrderDetailModal({
  orderId,
  onClose,
  onOrderUpdated,
}: OrderDetailModalProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);

  const onOrderUpdatedRef = useRef(onOrderUpdated);
  useEffect(() => {
    onOrderUpdatedRef.current = onOrderUpdated;
  }, [onOrderUpdated]);

  useEffect(() => {
    if (!orderId) return;
    let isMounted = true;

    async function loadDetail() {
      try {
        const res = await apiClient.getOrderById(orderId!);
        if (!isMounted) return;
        setOrder(res.data);
        setError(null);
        onOrderUpdatedRef.current?.(res.data);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load order detail.",
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [orderId]);

  if (!orderId) return null;

  const handleCancelOrder = async () => {
    if (!order || order.status === "CANCELLED") return;

    setCancelError(null);
    setCancelSuccess(null);
    try {
      setIsCancelling(true);
      const res = await apiClient.cancelOrder(order.id);
      setOrder(res.data);
      onOrderUpdatedRef.current?.(res.data);
      setCancelSuccess(
        "Order successfully cancelled and product stock has been returned.",
      );
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : "Failed to cancel order.",
      );
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <h3 className="text-lg font-bold text-slate-900">
                Order #{orderId}
              </h3>
              {order && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    order.status === "CANCELLED"
                      ? "bg-red-50 text-red-700 border border-red-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {order.status}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isCancelling}
              className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
            >
              ×
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto flex-1 space-y-4">
            {isLoading ? (
              <p className="text-center text-sm text-slate-500 py-8">
                Loading order detail...
              </p>
            ) : error || !order ? (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center text-xs sm:text-sm text-red-700">
                {error ?? "Order not found."}
              </div>
            ) : (
              <>
                {cancelSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 font-medium">
                    {cancelSuccess}
                  </div>
                )}

                {cancelError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
                    {cancelError}
                  </div>
                )}

                {/* Customer Info */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-500">Customer</span>
                  <span className="font-bold text-slate-900">
                    {order.customer}
                  </span>
                </div>

                {/* Order Items Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full table-fixed text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                      <tr>
                        <th className="w-[34%] py-2.5 px-3.5">SKU</th>
                        <th className="w-[18%] py-2.5 px-3.5 text-right">
                          Qty
                        </th>
                        <th className="w-[24%] py-2.5 px-3.5 text-right">
                          Price
                        </th>
                        <th className="w-[24%] py-2.5 px-3.5 text-right">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(order.items ?? []).map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3.5 font-semibold text-slate-800 truncate">
                            {item.sku}
                          </td>
                          <td className="py-2.5 px-3.5 text-right text-slate-700">
                            {item.qty}
                          </td>
                          <td className="py-2.5 px-3.5 text-right text-slate-700">
                            {formatRupiah(item.unit_price)}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900">
                            {formatRupiah(item.unit_price * item.qty)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Server Total */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-sm font-semibold text-slate-600">
                    Total Amount
                  </span>
                  <span className="text-lg font-extrabold text-slate-900">
                    {formatRupiah(order.total)}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-2.5 shrink-0">
            {order && order.status !== "CANCELLED" ? (
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={isCancelling}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={isCancelling}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
