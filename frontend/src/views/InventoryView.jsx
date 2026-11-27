import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Minus,
  PackagePlus,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CategoryIcon, getCategoryBg } from '../components/CategoryIcon.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR, getStockStatus } from '../utils/format.js';

const ALL_CATEGORIES = [
  'All',
  'Grains & Flour',
  'Dairy & Eggs',
  'Oils & Ghee',
  'Pulses & Spices',
  'Tea & Snacks',
  'Household',
];

export function InventoryView({
  onAddProduct,
  onEditProduct,
  onOpenStockModal,
}) {
  const { products, adjustStock, reportError } = useStore();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const counts = useMemo(() => {
    let low = 0;
    let out = 0;
    for (const p of products) {
      const s = getStockStatus(p.stock, p.minStock);
      if (s === 'Low Stock') low++;
      if (s === 'Out of Stock') out++;
    }
    return { total: products.length, low, out };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      const status = getStockStatus(p.stock, p.minStock);
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.localAliases.some((a) => a.includes(q))
      );
    });
  }, [products, search, categoryFilter, statusFilter]);

  const quickAdjust = async (product, delta) => {
    try {
      await adjustStock(product.id, delta, 'Quick adjust');
    } catch (error) {
      reportError(error.message || 'Could not adjust inventory');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#172B4D]">
            Product Inventory
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {counts.total} items ·{' '}
            <span className="text-[#D97706] font-semibold">{counts.low} low stock</span>{' '}
            ·{' '}
            <span className="text-[#EF4444] font-semibold">{counts.out} out of stock</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onAddProduct}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <PackagePlus size={15} />
          Add Product
        </button>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item (e.g. aata, milk, ghee, namak)..."
              className="w-full rounded-xl border border-[#DFDDD4] bg-[#F8F7F2]/60 pl-10 pr-3.5 py-2 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F8F7F2] border border-[#ECEAE2] rounded-xl self-start md:self-auto overflow-x-auto max-w-full">
            {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white text-[#172B4D] shadow-xs'
                      : 'text-[#64748B] hover:text-[#172B4D]'
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#172B4D] text-white'
                  : 'bg-[#F8F7F2] text-[#475569] hover:text-[#172B4D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            No products match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F7F2] border-b border-[#ECEAE2] text-xs text-[#64748B]">
                <tr>
                  <th className="text-left font-semibold px-6 py-3.5">Product</th>
                  <th className="text-left font-semibold px-4 py-3.5">Category</th>
                  <th className="text-right font-semibold px-4 py-3.5">Price</th>
                  <th className="text-center font-semibold px-4 py-3.5">
                    Available Stock
                  </th>
                  <th className="text-left font-semibold px-4 py-3.5">Status</th>
                  <th className="text-right font-semibold px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2]">
                {filtered.map((prod) => {
                  const status = getStockStatus(prod.stock, prod.minStock);
                  return (
                    <tr
                      key={prod.id}
                      className={`transition-colors ${
                        status === 'Out of Stock'
                          ? 'bg-[#FEF2F2]/40 hover:bg-[#FEF2F2]/70'
                          : status === 'Low Stock'
                            ? 'bg-[#FFFBEB]/40 hover:bg-[#FFFBEB]/70'
                            : 'hover:bg-[#F8F7F2]/70'
                      }`}
                    >
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getCategoryBg(
                              prod.category
                            )}`}
                          >
                            <CategoryIcon category={prod.category} />
                          </div>
                          <div>
                            <div className="font-bold text-[#172B4D]">
                              {prod.name}
                            </div>
                            <div className="text-xs text-[#64748B]">
                              Per {prod.unit} · Min {prod.minStock}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#475569] whitespace-nowrap">
                        {prod.category}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#172B4D] tabular-nums whitespace-nowrap">
                        {formatINR(prod.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => quickAdjust(prod, -1)}
                            disabled={prod.stock <= 0}
                            aria-label={`Decrease stock of ${prod.name}`}
                            className="w-7 h-7 rounded-lg border border-[#DFDDD4] bg-white flex items-center justify-center text-[#475569] hover:text-[#172B4D] disabled:opacity-40"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="min-w-[64px] text-center font-bold text-[#172B4D] tabular-nums">
                            {prod.stock} {prod.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => quickAdjust(prod, 1)}
                            aria-label={`Increase stock of ${prod.name}`}
                            className="w-7 h-7 rounded-lg border border-[#DFDDD4] bg-white flex items-center justify-center text-[#475569] hover:text-[#172B4D]"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            status === 'In Stock'
                              ? 'text-[#16A34A]'
                              : status === 'Low Stock'
                                ? 'text-[#D97706]'
                                : 'text-[#EF4444]'
                          }`}
                        >
                          {status === 'In Stock' ? (
                            <CheckCircle2 size={14} />
                          ) : status === 'Low Stock' ? (
                            <AlertTriangle size={14} />
                          ) : (
                            <XCircle size={14} />
                          )}
                          {status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenStockModal(prod)}
                            className="px-3 py-1.5 rounded-lg bg-[#F8F7F2] border border-[#DFDDD4] text-xs font-semibold text-[#172B4D] hover:bg-[#EFECE3]"
                          >
                            + Add Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditProduct(prod)}
                            aria-label={`Edit ${prod.name}`}
                            className="p-1.5 rounded-lg border border-[#DFDDD4] text-[#475569] hover:text-[#172B4D] hover:bg-[#F8F7F2]"
                          >
                            <Edit2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
