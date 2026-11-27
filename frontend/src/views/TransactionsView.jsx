import { Mic, Plus, Receipt, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { formatDateTime, formatINR, isSameDay } from '../utils/format.js';

export function TransactionsView({ onOpenReceipt, onOpenSaleModal }) {
  const { transactions } = useStore();
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [dateRange, setDateRange] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sevenDaysAgo = Date.now() - 7 * 86400 * 1000;

    return transactions.filter((tx) => {
      if (methodFilter !== 'All' && tx.paymentMethod !== methodFilter) {
        return false;
      }
      if (dateRange === 'today' && !isSameDay(tx.createdAt)) {
        return false;
      }
      if (
        dateRange === '7d' &&
        new Date(tx.createdAt).getTime() < sevenDaysAgo
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.customerName.toLowerCase().includes(q) ||
        tx.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, search, methodFilter, dateRange]);

  const filteredTotal = useMemo(
    () => filtered.reduce((s, t) => s + t.totalAmount, 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#172B4D]">
            Sales &amp; Transactions
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            Showing {filtered.length} bills · Total {formatINR(filteredTotal)} · Click any bill for receipt
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSaleModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus size={15} />
          New Bill
        </button>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bill ID, customer, or product..."
            className="w-full rounded-xl border border-[#DFDDD4] bg-[#F8F7F2]/60 pl-10 pr-3.5 py-2 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F8F7F2] border border-[#ECEAE2] rounded-xl">
            {['All', 'Cash', 'UPI', 'Udhaar'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  methodFilter === m
                    ? 'bg-white text-[#172B4D] shadow-xs'
                    : 'text-[#64748B] hover:text-[#172B4D]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F8F7F2] border border-[#ECEAE2] rounded-xl">
            {[
              { key: 'today', label: 'Today' },
              { key: '7d', label: 'Last 7 Days' },
              { key: 'all', label: 'All Time' },
            ].map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setDateRange(r.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  dateRange === r.key
                    ? 'bg-[#172B4D] text-white'
                    : 'text-[#64748B] hover:text-[#172B4D]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            No transactions match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F7F2] border-b border-[#ECEAE2] text-xs text-[#64748B]">
                <tr>
                  <th className="text-left font-semibold px-6 py-3.5">Bill ID</th>
                  <th className="text-left font-semibold px-4 py-3.5">Customer &amp; Items</th>
                  <th className="text-left font-semibold px-4 py-3.5">Date &amp; Time</th>
                  <th className="text-left font-semibold px-4 py-3.5">Payment</th>
                  <th className="text-left font-semibold px-4 py-3.5">Status</th>
                  <th className="text-right font-semibold px-6 py-3.5">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2]">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => onOpenReceipt(tx)}
                    className="hover:bg-[#F8F7F2]/75 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 font-mono font-semibold text-xs text-[#172B4D]">
                        <Receipt size={14} className="text-[#64748B]" />
                        {tx.id}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#64748B] flex items-center gap-1">
                        {tx.source === 'Voice' && <Mic size={11} className="text-[#16A34A]" />}
                        {tx.source}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-bold text-[#172B4D]">
                        {tx.customerName}
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        {tx.items
                          .map(
                            (i) =>
                              `${i.quantity} ${i.unit === 'packet' ? 'pkt' : i.unit} ${i.name.split(' ')[0]}`
                          )
                          .join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-[#475569] tabular-nums whitespace-nowrap">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-4 text-xs font-semibold text-[#172B4D] whitespace-nowrap">
                      {tx.paymentMethod}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          tx.status === 'Pending Udhaar'
                            ? 'text-[#EF4444]'
                            : 'text-[#16A34A]'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold text-[#172B4D] tabular-nums whitespace-nowrap">
                      {formatINR(tx.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
