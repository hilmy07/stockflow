export interface StockMovementItem {
  id: number;
  type: "in" | "out";
  qty: number;
  note: string;
  created_at: string;
}

interface MovementHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: { id: number; sku: string; name: string } | null;
  movements: StockMovementItem[];
  isLoading: boolean;
}

export function MovementHistoryModal({
  isOpen,
  onClose,
  product,
  movements,
  isLoading,
}: MovementHistoryModalProps) {
  if (!isOpen || !product) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Stock Movement History
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {product.sku} — {product.name}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1">
            {isLoading ? (
              <p className="text-center text-sm text-slate-500 py-8">
                Loading history...
              </p>
            ) : movements.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">
                {/* Belum ada riwayat pergerakan stok untuk produk ini. */}
                No stock movement history for this product yet.
              </p>
            ) : (
              <div className="space-y-3">
                {movements.map((mv) => (
                  <div
                    key={mv.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-bold uppercase ${
                            mv.type === "in"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {mv.type === "in"
                            ? `+${mv.qty} IN`
                            : `-${mv.qty} OUT`}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(mv.created_at).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 mt-1">
                        {mv.note || "-"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-6 py-3.5 border-t border-slate-100 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
