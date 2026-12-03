import { useState } from "react";

export interface StockAdjustmentPayload {
  type: "in" | "out";
  qty: number;
  note: string;
}

interface AdjustStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: { id: number; sku: string; name: string; stock: number } | null;
  onSubmit: (
    productId: number,
    payload: StockAdjustmentPayload,
  ) => Promise<void>;
}

export function AdjustStockModal({
  isOpen,
  onClose,
  product,
  onSubmit,
}: AdjustStockModalProps) {
  const [type, setType] = useState<"in" | "out">("in");
  const [qty, setQty] = useState("1");
  const [note, setNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedQty = Number(qty);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setErrorMsg("Quantity harus berupa bilangan bulat lebih dari 0.");
      return;
    }

    try {
      setIsSaving(true);
      await onSubmit(product.id, {
        type,
        qty: parsedQty,
        note: note.trim(),
      });
      onClose();
    } catch (err: unknown) {
      const apiErr = err as {
        code?: string;
        available?: number;
        message?: string;
      };
      if (apiErr?.code === "INSUFFICIENT_STOCK") {
        setErrorMsg(
          `INSUFFICIENT_STOCK. Available stock: ${
            apiErr.available ?? product.stock
          }.`,
        );
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to adjust stock.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Adjust Stock</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {product.sku} — {product.name} (Current:{" "}
                <span className="font-semibold text-slate-800">
                  {product.stock}
                </span>
                )
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Direction
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setType("in")}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    type === "in"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  + Stock In
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setType("out")}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    type === "out"
                      ? "bg-amber-50 border-amber-500 text-amber-700"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  - Stock Out
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                disabled={isSaving}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex: Restock supplier atau barang rusak"
                disabled={isSaving}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
              />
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
                {isSaving ? "Saving..." : "Confirm Adjustment"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
