import { useState } from "react";

export interface ProductFormData {
  id?: number;
  sku: string;
  name: string;
  price: number;
  stock: number;
  is_active: boolean;
}

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: ProductFormData | null;
  onSubmit: (data: ProductFormData) => Promise<void>;
}

export function ProductFormModal({
  isOpen,
  onClose,
  initialData,
  onSubmit,
}: ProductFormModalProps) {
  const isEdit = Boolean(initialData?.id);

  const [sku, setSku] = useState(initialData?.sku ?? "");
  const [name, setName] = useState(initialData?.name ?? "");
  const [price, setPrice] = useState(String(initialData?.price ?? 0));
  const [stock, setStock] = useState(String(initialData?.stock ?? 0));
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!sku.trim()) {
      setErrorMsg("SKU is required.");
      return;
    }
    if (!name.trim()) {
      setErrorMsg("Product name is required.");
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setErrorMsg("Price must be a whole number ≥ 0.");
      return;
    }
    if (!isEdit && (!Number.isInteger(parsedStock) || parsedStock < 0)) {
      setErrorMsg("Initial stock must be a whole number ≥ 0.");
      return;
    }

    try {
      setIsSaving(true);
      await onSubmit({
        id: initialData?.id,
        sku: sku.trim(),
        name: name.trim(),
        price: parsedPrice,
        stock: parsedStock,
        is_active: isActive,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save product.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">
              {isEdit ? "Edit Product" : "Add New Product"}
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

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                SKU <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Ex: SKU-98220"
                disabled={isSaving}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Wireless Mouse Pro"
                disabled={isSaving}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Price (Rp) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={isSaving}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
                />
              </div>

              {!isEdit && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Initial Stock
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    disabled={isSaving}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Active Status
                </p>
                <p className="text-xs text-slate-400">
                  {/* Produk nonaktif tidak dapat dipesan di order baru */}
                  Non-active products cannot be ordered in new orders.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={isSaving}
                className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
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
                {isSaving
                  ? "Saving..."
                  : isEdit
                    ? "Save Changes"
                    : "Create Product"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
