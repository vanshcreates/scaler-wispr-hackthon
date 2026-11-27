import { useState } from 'react';
import { formatINR } from '../utils/format.js';

export function DailySalesChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const maxVal = Math.max(1000, ...data.map((d) => d.total));

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-5 text-xs font-medium text-[#4A5568]">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#172B4D]" />
            Cash &amp; UPI
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#16A34A]" />
            Udhaar Credit
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-medium text-[#172B4D] tabular-nums">
            {data[hoveredIdx].label}: {formatINR(data[hoveredIdx].total)}
          </div>
        )}
      </div>

      <div className="relative h-52 flex items-end gap-2.5 sm:gap-4 pt-6 border-b border-[#E8E5DC]">
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-0 flex flex-col justify-between">
          {[1, 0.5, 0].map((ratio) => (
            <div
              key={ratio}
              className="w-full border-t border-dashed border-[#ECEAE2] flex justify-end"
            >
              <span className="-mt-2.5 pr-1 text-[11px] text-[#8A94A6] tabular-nums bg-white">
                {ratio > 0 ? formatINR(Math.round(maxVal * ratio)) : ''}
              </span>
            </div>
          ))}
        </div>

        {data.map((point, idx) => {
          const totalPct = Math.max(6, Math.round((point.total / maxVal) * 100));
          const cashPct =
            point.total > 0 ? Math.round((point.cashAndUpi / point.total) * 100) : 100;
          const udhaarPct = 100 - cashPct;
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={point.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative z-10 flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
            >
              {isHovered && (
                <div className="absolute -top-2 z-20 -translate-y-full bg-[#172B4D] text-white rounded-lg px-2.5 py-1.5 text-[11px] shadow-md whitespace-nowrap pointer-events-none">
                  <div className="font-semibold tabular-nums">
                    {formatINR(point.total)}
                  </div>
                  <div className="text-white/75 tabular-nums">
                    Cash/UPI: {formatINR(point.cashAndUpi)} · Udhaar: {formatINR(point.udhaar)}
                  </div>
                </div>
              )}

              <div
                className={`w-full max-w-[38px] rounded-t-lg overflow-hidden flex flex-col justify-end transition-opacity duration-150 ${
                  hoveredIdx !== null && !isHovered ? 'opacity-55' : 'opacity-100'
                }`}
                style={{ height: `${totalPct}%` }}
              >
                {point.udhaar > 0 && (
                  <div
                    className="w-full bg-[#16A34A] transition-all duration-200"
                    style={{ height: `${udhaarPct}%` }}
                  />
                )}
                {point.cashAndUpi > 0 && (
                  <div
                    className="w-full bg-[#172B4D] transition-all duration-200"
                    style={{ height: `${cashPct}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-4 pt-2.5">
        {data.map((point, idx) => (
          <div
            key={point.label}
            className={`flex-1 text-center text-xs tabular-nums transition-colors ${
              hoveredIdx === idx ? 'font-semibold text-[#172B4D]' : 'text-[#64748B]'
            }`}
          >
            {point.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CashVsCreditBar({ cash, upi, udhaar }) {
  const total = Math.max(1, cash + upi + udhaar);
  const cashPct = Math.round((cash / total) * 100);
  const upiPct = Math.round((upi / total) * 100);
  const udhaarPct = Math.max(0, 100 - cashPct - upiPct);

  return (
    <div className="space-y-4">
      <div className="h-3.5 w-full rounded-full bg-[#F1EFE7] overflow-hidden flex">
        <div
          className="h-full bg-[#172B4D] transition-all duration-300"
          style={{ width: `${cashPct}%` }}
          title={`Cash: ${formatINR(cash)}`}
        />
        <div
          className="h-full bg-[#16A34A] transition-all duration-300"
          style={{ width: `${upiPct}%` }}
          title={`UPI: ${formatINR(upi)}`}
        />
        <div
          className="h-full bg-[#D97706] transition-all duration-300"
          style={{ width: `${udhaarPct}%` }}
          title={`Udhaar: ${formatINR(udhaar)}`}
        />
      </div>

      <div className="grid grid-cols-3 gap-4 pt-1">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
            <span className="w-2 h-2 rounded-xs bg-[#172B4D]" />
            <span>Cash ({cashPct}%)</span>
          </div>
          <div className="mt-1 text-base font-bold text-[#172B4D] tabular-nums">
            {formatINR(cash)}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
            <span className="w-2 h-2 rounded-xs bg-[#16A34A]" />
            <span>UPI ({upiPct}%)</span>
          </div>
          <div className="mt-1 text-base font-bold text-[#172B4D] tabular-nums">
            {formatINR(upi)}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
            <span className="w-2 h-2 rounded-xs bg-[#D97706]" />
            <span>Udhaar ({udhaarPct}%)</span>
          </div>
          <div className="mt-1 text-base font-bold text-[#172B4D] tabular-nums">
            {formatINR(udhaar)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RevenueTrendLine({ points }) {
  const [activeIdx, setActiveIdx] = useState(null);
  const width = 560;
  const height = 180;
  const padX = 24;
  const padY = 20;
  const maxVal = Math.max(1000, ...points.map((p) => p.value));

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (p.value / maxVal) * (height - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`
      : '';

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 h-5">
        <span className="text-xs text-[#64748B]">
          Hover points for exact period revenue
        </span>
        {activeIdx !== null && coords[activeIdx] && (
          <span className="text-xs font-semibold text-[#172B4D] tabular-nums">
            {coords[activeIdx].label}: {formatINR(coords[activeIdx].value)}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-48 overflow-visible"
        role="img"
        aria-label="Revenue trend chart"
      >
        <defs>
          <linearGradient id="vkAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16A34A" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#ECEAE2"
              strokeDasharray="4 4"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#vkAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#16A34A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, idx) => (
          <g
            key={c.label}
            onMouseEnter={() => setActiveIdx(idx)}
            onMouseLeave={() => setActiveIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={activeIdx === idx ? 5.5 : 3.5}
              fill="#FFFFFF"
              stroke="#16A34A"
              strokeWidth="2.5"
            />
            <text
              x={c.x}
              y={height - 2}
              textAnchor="middle"
              className="fill-[#64748B] text-[11px]"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
