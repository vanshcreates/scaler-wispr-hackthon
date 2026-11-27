import { Plus, Search, UserPlus, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { formatDateShort, formatINR, formatRelativeTime } from '../utils/format.js';

export function CustomersView({
  onAddCustomer,
  onSelectCustomer,
  onReceivePayment,
}) {
  const { customers } = useStore();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('balance');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'balance') return b.outstandingBalance - a.outstandingBalance;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return (
          new Date(b.lastTransactionAt).getTime() -
          new Date(a.lastTransactionAt).getTime()
        );
      });
  }, [customers, search, sortBy]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#172B4D]">Customers</h1>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {customers.length} registered khata accounts · Click any customer for profile &amp; history
          </p>
        </div>
        <button
          type="button"
          onClick={onAddCustomer}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <UserPlus size={15} />
          Add Customer
        </button>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or area..."
            className="w-full rounded-xl border border-[#DFDDD4] bg-[#F8F7F2]/60 pl-10 pr-3.5 py-2 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8F7F2] border border-[#ECEAE2] rounded-xl self-start sm:self-auto">
          {[
            { id: 'balance', label: 'Highest Udhaar' },
            { id: 'recent', label: 'Recent Activity' },
            { id: 'name', label: 'A–Z' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                sortBy === opt.id
                  ? 'bg-white text-[#172B4D] shadow-xs'
                  : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[#64748B]">No customers match &ldquo;{search}&rdquo;.</p>
            <button
              type="button"
              onClick={onAddCustomer}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold"
            >
              <Plus size={14} /> Add Customer
            </button>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F7F2] border-b border-[#ECEAE2] text-xs text-[#64748B]">
                  <tr>
                    <th className="text-left font-semibold px-6 py-3.5">Customer</th>
                    <th className="text-left font-semibold px-4 py-3.5">Phone Number</th>
                    <th className="text-left font-semibold px-4 py-3.5">Last Transaction</th>
                    <th className="text-right font-semibold px-4 py-3.5">Lifetime Spend</th>
                    <th className="text-right font-semibold px-4 py-3.5">Outstanding Balance</th>
                    <th className="text-right font-semibold px-6 py-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE2]">
                  {filtered.map((cust) => (
                    <tr
                      key={cust.id}
                      onClick={() => onSelectCustomer(cust)}
                      className="hover:bg-[#F8F7F2]/70 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-[#172B4D]">{cust.name}</div>
                        <div className="text-xs text-[#64748B] mt-0.5">{cust.address}</div>
                      </td>
                      <td className="px-4 py-4 text-[#475569] tabular-nums whitespace-nowrap">
                        {cust.phone}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        <div>{formatRelativeTime(cust.lastTransactionAt)}</div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {formatDateShort(cust.lastTransactionAt)}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-[#172B4D] tabular-nums whitespace-nowrap">
                        {formatINR(cust.totalLifetimeSpend)}
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <span
                          className={`font-extrabold tabular-nums ${
                            cust.outstandingBalance > 0
                              ? 'text-[#EF4444]'
                              : 'text-[#16A34A]'
                          }`}
                        >
                          {formatINR(cust.outstandingBalance)}
                        </span>
                      </td>
                      <td
                        className="px-6 py-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {cust.outstandingBalance > 0 ? (
                          <button
                            type="button"
                            onClick={() => onReceivePayment(cust.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] text-xs font-semibold hover:bg-[#BBF7D0]/70 transition-colors"
                          >
                            <Wallet size={13} />
                            Receive
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectCustomer(cust)}
                            className="px-3 py-1.5 rounded-lg border border-[#DFDDD4] text-xs font-semibold text-[#475569] hover:bg-[#F8F7F2]"
                          >
                            View Profile
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-[#ECEAE2]">
              {filtered.map((cust) => (
                <div
                  key={cust.id}
                  onClick={() => onSelectCustomer(cust)}
                  className="p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F8F7F2]/60"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#172B4D] truncate">
                      {cust.name}
                    </div>
                    <div className="text-xs text-[#64748B] tabular-nums mt-0.5">
                      {cust.phone} · {formatRelativeTime(cust.lastTransactionAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-sm font-extrabold tabular-nums ${
                        cust.outstandingBalance > 0
                          ? 'text-[#EF4444]'
                          : 'text-[#16A34A]'
                      }`}
                    >
                      {formatINR(cust.outstandingBalance)}
                    </div>
                    {cust.outstandingBalance > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReceivePayment(cust.id);
                        }}
                        className="mt-1 text-xs font-semibold text-[#16A34A]"
                      >
                        Receive
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
