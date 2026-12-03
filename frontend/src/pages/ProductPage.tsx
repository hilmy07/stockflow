import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { apiClient, ApiError } from "../types/client";
import type { Product, StockMovement } from "../types/api";
import { formatRelativeTime, formatRupiah } from "../utils/format";
import { ProductFormModal } from "../components/ProductPage/ProductFormModal";
import { AdjustStockModal } from "../components/ProductPage/AdjustStockModal";
import { CreateOrderModal } from "../components/ProductPage/CreateOrderModal";
import { MovementHistoryModal } from "../components/ProductPage/MovementHistoryModal";

type FilterTab = "all" | "active" | "inactive" | "low_stock";

function ProductPage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [allProductsSummary, setAllProductsSummary] = useState<Product[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  useEffect(() => {
    if (openMenuId === null) return;

    const handleClickOutside = () => {
      setOpenMenuId(null);
    };

    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, [openMenuId]);

  // Modal States
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const refreshProducts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [filteredRes, summaryRes] = await Promise.all([
        apiClient.getProducts({
          search: debouncedSearch,
          page: 1,
          limit: 100,
        }),
        apiClient.getProducts({
          page: 1,
          limit: 1000,
        }),
      ]);

      setProducts(filteredRes.data ?? []);
      setAllProductsSummary(summaryRes.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load product data from server.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        const [filteredRes, summaryRes] = await Promise.all([
          apiClient.getProducts({
            search: debouncedSearch,
            page: 1,
            limit: 100,
          }),
          apiClient.getProducts({
            page: 1,
            limit: 1000,
          }),
        ]);

        if (!isMounted) return;
        setProducts(filteredRes.data ?? []);
        setAllProductsSummary(summaryRes.data ?? []);
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load product data from server.",
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, [debouncedSearch]);

  const totalProducts = allProductsSummary.length;
  const activeProductsCount = allProductsSummary.filter(
    (p) => p.is_active,
  ).length;
  const totalStockValue = allProductsSummary.reduce(
    (sum, p) => sum + p.price * p.stock,
    0,
  );
  const lowStockCount = allProductsSummary.filter((p) => p.stock <= 10).length;

  // Filter status tab
  const displayedProducts = products.filter((item) => {
    if (activeTab === "active") return item.is_active;
    if (activeTab === "inactive") return !item.is_active;
    if (activeTab === "low_stock") return item.stock <= 10;
    return true;
  });

  const renderStatusBadge = (item: Product) => {
    if (!item.is_active) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
          Inactive
        </span>
      );
    }
    if (item.stock <= 10) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          Low Stock
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        Active
      </span>
    );
  };

  const handleOpenHistory = async (item: Product) => {
    setHistoryProduct(item);
    setMovements([]);
    setIsHistoryLoading(true);
    try {
      const res = await apiClient.getProductMovements(item.id);
      setMovements(res.data ?? []);
    } catch (err) {
      setActionAlert(
        err instanceof Error ? err.message : "Gagal memuat riwayat stok.",
      );
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const handleDeleteProduct = async (item: Product) => {
    setActionAlert(null);
    try {
      await apiClient.deleteProduct(item.id);
      await refreshProducts();
    } catch (err) {
      if (err instanceof ApiError && err.code === "PRODUCT_HAS_HISTORY") {
        setActionAlert(
          `Product ${item.sku} cannot be deleted because it has stock movement history (PRODUCT_HAS_HISTORY).`,
        );
      } else {
        setActionAlert(
          err instanceof Error ? err.message : "Failed to delete product.",
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 selection:bg-blue-100 selection:text-blue-700 overflow-x-hidden">
      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 mt-24">
        {/* Alert Banner */}
        {actionAlert && (
          <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs sm:text-sm text-red-700 font-medium">
            <span>{actionAlert}</span>
            <button
              type="button"
              onClick={() => setActionAlert(null)}
              className="text-red-500 hover:text-red-800 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Summary Cards Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-6 sm:mb-8">
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col justify-between">
            <h2 className="text-sm sm:text-base font-medium text-slate-500 mb-3">
              Total Products
            </h2>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {totalProducts}
            </p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col justify-between">
            <h2 className="text-sm sm:text-base font-medium text-slate-500 mb-3">
              Active Products
            </h2>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {activeProductsCount}
            </p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col justify-between">
            <h2 className="text-sm sm:text-base font-medium text-slate-500 mb-3">
              Total Stock Value
            </h2>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {formatRupiah(totalStockValue)}
            </p>
          </div>

          <div className="bg-amber-50/40 p-5 sm:p-6 rounded-2xl shadow-sm border border-amber-200/80 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm sm:text-base font-medium text-slate-700">
                Low Stock (≤ 10)
              </h2>
              <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                Attention
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-amber-700">
              {lowStockCount}
            </p>
          </div>
        </section>

        {/* Products Table Card */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200/80">
          {/* Toolbar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative w-full sm:w-64 lg:w-72">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setIsLoading(true);
                  }}
                  placeholder="Search SKU or name..."
                  className="w-full pl-3.5 pr-9 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18a7.5 7.5 0 006.15-3.35z"
                  />
                </svg>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100/80 border border-slate-200/80 rounded-xl">
                {[
                  { key: "all", label: "All" },
                  { key: "active", label: "Active" },
                  { key: "inactive", label: "Inactive" },
                  { key: "low_stock", label: "Low stock" },
                ].map((tab) => {
                  const isSelected = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.key as FilterTab);
                        setOpenMenuId(null);
                      }}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer ${
                        isSelected
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setIsProductModalOpen(true);
                }}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 active:scale-[0.99] rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <span>+</span>
                <span>Add Product</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCreateOrderOpen(true)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-teal-700 bg-white hover:bg-teal-50 border border-teal-200 active:scale-[0.99] rounded-xl transition-all cursor-pointer"
              >
                Create Order
              </button>
            </div>
          </div>

          {/* 3 States: Loading / Error + Retry / Empty / Data */}
          {isLoading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading products...
            </div>
          ) : error ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-red-600 mb-3">{error}</p>
              <button
                type="button"
                onClick={refreshProducts}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No products found
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search or filter criteria, or add a new
                product.
              </p>
            </div>
          ) : (
            <>
              {/* Tampilan Mobile */}
              <div className="md:hidden divide-y divide-slate-100">
                {displayedProducts.map((item) => (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium text-slate-500">
                          {item.sku}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.name}
                        </h3>
                      </div>
                      {renderStatusBadge(item)}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl">
                      <div>
                        <span className="text-slate-400 block">Price</span>
                        <span className="font-semibold text-slate-800">
                          {formatRupiah(item.price)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Stock</span>
                        <span
                          className={`font-semibold ${
                            item.stock <= 10 && item.is_active
                              ? "text-red-600"
                              : "text-slate-800"
                          }`}
                        >
                          {item.stock}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Updated</span>
                        <span className="text-slate-600">
                          {formatRelativeTime(item.last_movement_at)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(item);
                          setIsProductModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg cursor-pointer"
                      >
                        Edit/View
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdjustProduct(item)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                      >
                        Adjust
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenHistory(item)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(item)}
                        className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tampilan Tablet & Desktop */}
              <div className="hidden md:block w-full">
                <table className="w-full table-fixed text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                      <th className="w-[13%] py-3.5 px-4">SKU</th>
                      <th className="w-[23%] py-3.5 px-4">Name</th>
                      <th className="w-[15%] py-3.5 px-4">Price</th>
                      <th className="w-[9%] py-3.5 px-4">Stock</th>
                      <th className="w-[13%] py-3.5 px-4">Status</th>
                      <th className="w-[13%] py-3.5 px-4">Last Movement</th>
                      <th className="w-[14%] py-3.5 px-4 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {displayedProducts.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-medium text-slate-700 truncate">
                          {item.sku}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 wrap-break-words">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {formatRupiah(item.price)}
                        </td>
                        <td
                          className={`py-3.5 px-4 font-semibold ${
                            item.stock <= 10 && item.is_active
                              ? "text-red-600"
                              : "text-slate-800"
                          }`}
                        >
                          {item.stock}
                        </td>
                        <td className="py-3.5 px-4">
                          {renderStatusBadge(item)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          {formatRelativeTime(item.last_movement_at)}
                        </td>
                        <td className="py-3.5 px-4 text-right relative">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(item);
                                setIsProductModalOpen(true);
                              }}
                              className="text-xs lg:text-sm font-medium text-teal-600 hover:text-teal-800 transition-colors cursor-pointer"
                            >
                              Edit/View
                            </button>

                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId(
                                    openMenuId === item.id ? null : item.id,
                                  );
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                                aria-label="More actions"
                              >
                                •••
                              </button>

                              {openMenuId === item.id && (
                                <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-30 text-left text-xs">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setAdjustProduct(item);
                                    }}
                                    className="w-full px-3.5 py-2 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                                  >
                                    Adjust Stock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleOpenHistory(item);
                                    }}
                                    className="w-full px-3.5 py-2 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                                  >
                                    Movement History
                                  </button>
                                  <hr className="my-1 border-slate-100" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleDeleteProduct(item);
                                    }}
                                    className="w-full px-3.5 py-2 text-red-600 hover:bg-red-50 font-medium cursor-pointer"
                                  >
                                    Delete Product
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </main>

      {/* 1. Modal Add / Edit Product */}
      <ProductFormModal
        key={
          isProductModalOpen
            ? `product-${editingProduct?.id ?? "new"}`
            : "product-closed"
        }
        isOpen={isProductModalOpen}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        initialData={editingProduct}
        onSubmit={async (formData) => {
          if (formData.id) {
            await apiClient.updateProduct(formData.id, {
              sku: formData.sku,
              name: formData.name,
              price: formData.price,
              is_active: formData.is_active,
            });
          } else {
            await apiClient.createProduct({
              sku: formData.sku,
              name: formData.name,
              price: formData.price,
              stock: formData.stock,
              is_active: formData.is_active,
            });
          }
          await refreshProducts();
        }}
      />

      {/* 2. Modal Adjust Stock */}
      <AdjustStockModal
        key={adjustProduct ? `adjust-${adjustProduct.id}` : "adjust-closed"}
        isOpen={Boolean(adjustProduct)}
        onClose={() => setAdjustProduct(null)}
        product={adjustProduct}
        onSubmit={async (productId, payload) => {
          await apiClient.adjustStock(productId, payload);
          await refreshProducts();
        }}
      />

      {/* 3. Modal Create Order */}
      <CreateOrderModal
        key={isCreateOrderOpen ? "create-order-open" : "create-order-closed"}
        isOpen={isCreateOrderOpen}
        onClose={() => setIsCreateOrderOpen(false)}
        products={allProductsSummary}
        onSubmit={async (payload) => {
          const res = await apiClient.createOrder(payload);
          await refreshProducts();
          return res.data;
        }}
        onViewOrderDetail={(orderId) => navigate(`/orders/${orderId}`)}
      />

      {/* 4. Modal Movement History */}
      <MovementHistoryModal
        isOpen={Boolean(historyProduct)}
        onClose={() => setHistoryProduct(null)}
        product={historyProduct}
        movements={movements}
        isLoading={isHistoryLoading}
      />
    </div>
  );
}

export default ProductPage;
