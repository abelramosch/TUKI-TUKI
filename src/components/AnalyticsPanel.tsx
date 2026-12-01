'use client';

import React, { useMemo, useState } from 'react';
import { PieChart, BarChart3, FileSpreadsheet } from 'lucide-react';
import {
  downloadTransactionsCsv,
  formatMoney,
  formatShortMonthLabel,
  getCategoryOption,
  shiftMonthKey,
} from '@/lib/constants';
import type { CurrencyCode, Transaction } from '@/lib/types';

interface AnalyticsPanelProps {
  coupleName: string;
  currencyCode: CurrencyCode;
  periodLabel: string;
  activeMonthKey: string;
  isAllTime: boolean;
  periodTransactions: Transaction[];
  allTransactions: Transaction[];
}

export function AnalyticsPanel({
  coupleName,
  currencyCode,
  periodLabel,
  activeMonthKey,
  isAllTime,
  periodTransactions,
  allTransactions,
}: AnalyticsPanelProps) {
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);

  // Category breakdown for donut chart
  const categorySlices = useMemo(() => {
    const sums: Record<string, number> = {};
    let totalExp = 0;
    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      sums[tx.category] = (sums[tx.category] ?? 0) + tx.amount;
      totalExp += tx.amount;
    }

    const sorted = Object.entries(sums)
      .sort((a, b) => b[1] - a[1])
      .map(([catId, amount]) => {
        const cat = getCategoryOption(catId);
        return {
          cat,
          amount,
          pct: totalExp > 0 ? (amount / totalExp) * 100 : 0,
        };
      });

    // Compute SVG stroke-dasharray offsets on radius 70 (circumference ~ 439.82)
    const r = 70;
    const circumference = 2 * Math.PI * r;
    const withArc: Array<{
      cat: ReturnType<typeof getCategoryOption>;
      amount: number;
      pct: number;
      length: number;
      offset: number;
      circumference: number;
    }> = [];
    let cumulative = 0;
    for (const item of sorted) {
      const length = (item.pct / 100) * circumference;
      const offset = -cumulative;
      cumulative += length;
      withArc.push({ ...item, length, offset, circumference });
    }

    return { totalExp, items: withArc };
  }, [periodTransactions]);

  // 6-month trend bars ending at activeMonthKey
  const sixMonthTrend = useMemo(() => {
    const months: string[] = [];
    for (let i = -5; i <= 0; i++) {
      months.push(shiftMonthKey(activeMonthKey, i));
    }

    const buckets = months.map((mKey) => {
      let income = 0;
      let expense = 0;
      for (const tx of allTransactions) {
        if (tx.occurred_at.slice(0, 7) !== mKey) continue;
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }
      return {
        monthKey: mKey,
        label: formatShortMonthLabel(mKey),
        income,
        expense,
      };
    });

    const maxVal = Math.max(
      1,
      ...buckets.map((b) => Math.max(b.income, b.expense))
    );

    return { buckets, maxVal };
  }, [activeMonthKey, allTransactions]);

  const activeSlice = hoveredCatId
    ? categorySlices.items.find((i) => i.cat.id === hoveredCatId) ?? null
    : null;

  const handleExportPeriod = () => {
    const safeCouple = coupleName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tuki-tuki';
    const suffix = isAllTime ? 'historial-completo' : activeMonthKey;
    downloadTransactionsCsv(periodTransactions, currencyCode, `${safeCouple}-${suffix}.csv`);
  };

  const handleExportAll = () => {
    const safeCouple = coupleName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tuki-tuki';
    downloadTransactionsCsv(allTransactions, currencyCode, `${safeCouple}-todo.csv`);
  };

  return (
    <section className="analytics-layout">
      {/* Export Bar */}
      <div className="cartoon-card export-banner">
        <div>
          <h2 className="panel-title">📊 Resumen visual y exportación</h2>
          <p className="panel-subtitle">
            Descarga sus movimientos en archivo <strong>.CSV</strong> compatible con Excel y Google
            Sheets.
          </p>
        </div>
        <div className="export-actions">
          <button
            type="button"
            className="btn btn-mint btn-sm"
            onClick={handleExportPeriod}
            disabled={periodTransactions.length === 0}
          >
            <FileSpreadsheet size={16} />
            Exportar {isAllTime ? 'todo' : periodLabel} ({periodTransactions.length})
          </button>
          {!isAllTime && allTransactions.length > periodTransactions.length && (
            <button
              type="button"
              className="btn btn-white btn-sm"
              onClick={handleExportAll}
            >
              <FileSpreadsheet size={16} />
              Exportar historial completo ({allTransactions.length})
            </button>
          )}
        </div>
      </div>

      <div className="workspace-grid">
        {/* Donut Chart: Gastos por categoría */}
        <div className="cartoon-card panel-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <PieChart size={22} color="#FF5C8A" />
              <h3 className="panel-title">Gastos por categoría</h3>
            </div>
            <span className="count-pill">{periodLabel}</span>
          </div>

          {categorySlices.items.length === 0 ? (
            <div className="empty-state">
              <span style={{ fontSize: '2.2rem' }}>🍩🐾</span>
              <h3>Sin gastos en este periodo</h3>
              <p>Registra gastos para ver el gráfico circular por categoría.</p>
            </div>
          ) : (
            <div className="donut-wrapper">
              <div className="donut-svg-box">
                <svg viewBox="0 0 200 200" className="donut-svg" role="img" aria-label="Gráfico circular de gastos por categoría">
                  {/* Outer comic ring */}
                  <circle cx="100" cy="100" r="89" fill="#FFF8EB" stroke="#2B1435" strokeWidth="3.5" />
                  <g transform="rotate(-90 100 100)">
                    {categorySlices.items.map((slice) => {
                      const isHovered = hoveredCatId === slice.cat.id;
                      return (
                        <circle
                          key={slice.cat.id}
                          cx="100"
                          cy="100"
                          r="70"
                          fill="none"
                          stroke={slice.cat.color}
                          strokeWidth={isHovered ? 34 : 28}
                          strokeDasharray={`${Math.max(2, slice.length - 1.5)} ${slice.circumference}`}
                          strokeDashoffset={slice.offset}
                          style={{ cursor: 'pointer', transition: 'stroke-width 0.18s ease' }}
                          onMouseEnter={() => setHoveredCatId(slice.cat.id)}
                          onMouseLeave={() => setHoveredCatId(null)}
                          onClick={() =>
                            setHoveredCatId(hoveredCatId === slice.cat.id ? null : slice.cat.id)
                          }
                        />
                      );
                    })}
                  </g>
                  {/* Inner cutout */}
                  <circle cx="100" cy="100" r="52" fill="#FFFFFF" stroke="#2B1435" strokeWidth="3.5" />
                </svg>

                <div className="donut-center-label">
                  {activeSlice ? (
                    <>
                      <span style={{ fontSize: '1.35rem', lineHeight: 1 }}>{activeSlice.cat.emoji}</span>
                      <strong className="donut-center-val">
                        {formatMoney(activeSlice.amount, currencyCode)}
                      </strong>
                      <span className="donut-center-sub">{Math.round(activeSlice.pct)}%</span>
                    </>
                  ) : (
                    <>
                      <span className="donut-center-sub">Total gastos</span>
                      <strong className="donut-center-val">
                        {formatMoney(categorySlices.totalExp, currencyCode)}
                      </strong>
                    </>
                  )}
                </div>
              </div>

              <div className="donut-legend">
                {categorySlices.items.map((slice) => (
                  <button
                    key={slice.cat.id}
                    type="button"
                    className={`legend-row ${hoveredCatId === slice.cat.id ? 'active' : ''}`}
                    onMouseEnter={() => setHoveredCatId(slice.cat.id)}
                    onMouseLeave={() => setHoveredCatId(null)}
                    onClick={() =>
                      setHoveredCatId(hoveredCatId === slice.cat.id ? null : slice.cat.id)
                    }
                  >
                    <span className="legend-dot" style={{ backgroundColor: slice.cat.color }} />
                    <span className="legend-name">
                      {slice.cat.emoji} {slice.cat.label}
                    </span>
                    <span className="legend-amt">
                      {formatMoney(slice.amount, currencyCode)} ({Math.round(slice.pct)}%)
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 6-Month Bar Chart: Ingresos vs Gastos */}
        <aside className="cartoon-card panel-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <BarChart3 size={22} color="#18C59B" />
              <h3 className="panel-title">Últimos 6 meses</h3>
            </div>
            <div style={{ display: 'flex', gap: 10, fontSize: '0.78rem', fontWeight: 800 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span className="legend-dot" style={{ backgroundColor: 'var(--mint)' }} /> Ingresos
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span className="legend-dot" style={{ backgroundColor: 'var(--pink)' }} /> Gastos
              </span>
            </div>
          </div>

          <div className="bar-chart-grid">
            {sixMonthTrend.buckets.map((b) => {
              const incH = Math.round((b.income / sixMonthTrend.maxVal) * 100);
              const expH = Math.round((b.expense / sixMonthTrend.maxVal) * 100);
              const isSelected = !isAllTime && b.monthKey === activeMonthKey;
              return (
                <div key={b.monthKey} className={`bar-col ${isSelected ? 'selected' : ''}`}>
                  <div className="bar-pair">
                    <div
                      className="bar-pill bar-pill-income"
                      style={{ height: `${b.income > 0 ? Math.max(8, incH) : 3}%` }}
                      title={`Ingresos ${b.label}: ${formatMoney(b.income, currencyCode)}`}
                    />
                    <div
                      className="bar-pill bar-pill-expense"
                      style={{ height: `${b.expense > 0 ? Math.max(8, expH) : 3}%` }}
                      title={`Gastos ${b.label}: ${formatMoney(b.expense, currencyCode)}`}
                    />
                  </div>
                  <span className="bar-label">{b.label}</span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
