import { useState } from "react";

export interface OrderItemInput {
  sku: string;
  qty: number;
}

export interface CreatedOrderResponse {
  id: number;
  customer: string;
  status: string;
  total: number;
  items: Array<{
    sku: string;
    qty: number;
    unit_price: number;
  }>;
}

interface ProductOption {
  sku: string;
  name: string;
  price: number;
  stock: number;
  is_active: boolean;
}

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductOption[];
  onSubmit: (payload: {
    customer: string;
    items: OrderItemInput[];
  }) => Promise<CreatedOrderResponse>;
  onViewOrderDetail?: (orderId: number) => void;
}

export function CreateOrderModal({
  isOpen,
  onClose,
  products,
  onSubmit,
  onViewOrderDetail,
}: CreateOrderModalProps) {
  const activeProducts = products.filter((p) => p.is_active);

  const [customer, setCustomer] = useState("");
  const [items, setItems] = useState<Array<{ sku: string; qty: string }>>(
    () => [{ sku: activeProducts[0]?.sku ?? "", qty: "1" }],
  );

  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [skuConflict, setSkuConflict] = useState<{
    sku: string;
    available: number;
  } | null>(null);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderResponse | null>(
    null,
  );

  if (!isOpen) return null;

  const handleAddRow = () => {
    setItems((prev) => [
      ...prev,
      { sku: activeProducts[0]?.sku ?? "", qty: "1" },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleChangeRow = (
    index: number,
    field: "sku" | "qty",
    value: string,
  ) => {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
    if (skuConflict) setSkuConflict(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSkuConflict(null);

    if (!customer.trim()) {
      setValidationError("Customer name is required.");
      return;
    }

    const parsedItems: OrderItemInput[] = [];
    for (const row of items) {
      const q = Number(row.qty);
      if (!row.sku.trim()) {
        setValidationError("Each item row must select a product SKU.");
        return;
      }
      if (!Number.isInteger(q) || q <= 0) {
        setValidationError(
          `Quantity for ${row.sku} must be a positive integer.`,
        );
        return;
      }
      parsedItems.push({ sku: row.sku.trim(), qty: q });
    }

    try {
      setIsSaving(true);
      const res = await onSubmit({
        customer: customer.trim(),
        items: parsedItems,
      });
      setCreatedOrder(res);
    } catch (err: unknown) {
      const apiErr = err as {
        code?: string;
        sku?: string;
        available?: number;
        message?: string;
      };
      if (apiErr?.code === "INSUFFICIENT_STOCK" && apiErr.sku) {
        setSkuConflict({
          sku: apiErr.sku,
          available: apiErr.available ?? 0,
        });
      } else {
        setValidationError(
          err instanceof Error ? err.message : "Failed to create order.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
            <h3 className="text-lg font-bold text-slate-900">
              {createdOrder
                ? `Order #${createdOrder.id} Created`
                : "Create New Order"}
            </h3>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1">
            {createdOrder ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                  <p className="text-sm font-bold">
                    Order successfully created!
                  </p>
                  <p className="text-xs mt-1">
                    Customer:{" "}
                    <span className="font-semibold">
                      {createdOrder.customer}
                    </span>{" "}
                    • Status:{" "}
                    <span className="font-semibold">{createdOrder.status}</span>
                  </p>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3.5">SKU</th>
                        <th className="py-2.5 px-3.5 text-right">Qty</th>
                        <th className="py-2.5 px-3.5 text-right">Unit Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {createdOrder.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3.5 font-medium">
                            {it.sku}
                          </td>
                          <td className="py-2.5 px-3.5 text-right">{it.qty}</td>
                          <td className="py-2.5 px-3.5 text-right">
                            Rp {it.unit_price.toLocaleString("id-ID")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-sm font-semibold text-slate-600">
                    Server-Computed Total
                  </span>
                  <span className="text-lg font-extrabold text-slate-900">
                    Rp {createdOrder.total.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  {onViewOrderDetail && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewOrderDetail(createdOrder.id);
                      }}
                      className="px-4 py-2 text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors cursor-pointer"
                    >
                      View Order Detail
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {validationError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
                    {validationError}
                  </div>
                )}

                {skuConflict && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-xs sm:text-sm text-red-700">
                    <p className="font-bold">Insufficient Stock (409)</p>
                    <p className="mt-0.5">
                      Product{" "}
                      <span className="font-bold underline">
                        {skuConflict.sku}
                      </span>{" "}
                      is only available in{" "}
                      <span className="font-bold">{skuConflict.available}</span>{" "}
                      unit.
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    placeholder="Ex: Budi Santoso"
                    disabled={isSaving}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Order Items <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAddRow}
                      disabled={isSaving}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-800 cursor-pointer"
                    >
                      + Add Item
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((row, idx) => {
                      const isFailedRow =
                        skuConflict && skuConflict.sku === row.sku;

                      return (
                        <div
                          key={idx}
                          className={`p-2.5 rounded-xl border transition-all ${
                            isFailedRow
                              ? "bg-red-50/70 border-red-400 ring-2 ring-red-500/20"
                              : "bg-slate-50/60 border-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <select
                              value={row.sku}
                              onChange={(e) =>
                                handleChangeRow(idx, "sku", e.target.value)
                              }
                              disabled={isSaving}
                              className="flex-1 px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                            >
                              <option value="">-- Pilih Produk --</option>
                              {activeProducts.map((p) => (
                                <option key={p.sku} value={p.sku}>
                                  {p.sku} - {p.name} (Stok: {p.stock})
                                </option>
                              ))}
                            </select>

                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={row.qty}
                              onChange={(e) =>
                                handleChangeRow(idx, "qty", e.target.value)
                              }
                              disabled={isSaving}
                              className="w-20 px-2.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-center focus:outline-none focus:border-blue-500"
                            />

                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(idx)}
                                disabled={isSaving}
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Delete this item row"
                              >
                                ✕
                              </button>
                            )}
                          </div>

                          {isFailedRow && (
                            <p className="text-[11px] font-semibold text-red-600 mt-1.5">
                              * Insufficient stock for {skuConflict.sku}{" "}
                              (Available: {skuConflict.available})
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSaving}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? "Creating Order..." : "Submit Order"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
