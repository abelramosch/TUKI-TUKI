'use client';

import React, { useMemo, useState } from 'react';
import { ShieldAlert, Plus, Trash2, Save } from 'lucide-react';
import {
  CATEGORIES,
  formatMoney,
  formatMonthLabel,
  getCategoryOption,
  getCurrencyOption,
} from '@/lib/constants';
import type {
  CatAvatarId,
  CatMood,
  CategoryBudget,
  CurrencyCode,
  Transaction,
} from '@/lib/types';
import { CatAvatar } from './CatAvatar';

interface BudgetsPanelProps {
  currencyCode: CurrencyCode;
  periodLabel: string;
  activeMonthKey: string;
  isAllTime: boolean;
  budgets: CategoryBudget[];
  /** Transactions filtered to the active month (always monthly for budget tracking) */
  monthlyTransactions: Transaction[];
  mascotCat: CatAvatarId;
  onSaveBudget: (category: string, monthlyLimit: number) => Promise<void> | void;
  onDeleteBudget: (budget: CategoryBudget) => Promise<void> | void;
}

export function BudgetsPanel({
  currencyCode,
  activeMonthKey,
  isAllTime,
  budgets,
  monthlyTransactions,
  mascotCat,
  onSaveBudget,
  onDeleteBudget,
}: BudgetsPanelProps) {
  const expenseCategories = CATEGORIES.filter((c) => c.type === 'expense');
  const currency = getCurrencyOption(currencyCode);

  const [selectedCat, setSelectedCat] = useState<string>(expenseCategories[0].id);
  const [limitStr, setLimitStr] = useState('');
  const [saving, setSaving] = useState(false);

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthlyTransactions) {
      if (tx.type !== 'expense') continue;
      map[tx.category] = (map[tx.category] ?? 0) + tx.amount;
    }
    return map;
  }, [monthlyTransactions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(limitStr.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) return;
    setSaving(true);
    try {
      await onSaveBudget(selectedCat, Math.round(num * 100) / 100);
      setLimitStr('');
    } finally {
      setSaving(false);
    }
  };

  // Overall cat reaction across all budgets
  const overallStatus = useMemo(() => {
    if (budgets.length === 0) {
      return {
        mood: 'happy' as CatMood,
        title: '¡Ponle topes a sus categorías!',
        desc: 'El gatito les avisará con su carita cuando estén cerca del límite del mes.',
        tone: 'mint',
      };
    }
    let maxRatio = 0;
    for (const b of budgets) {
      const spent = spentByCategory[b.category] ?? 0;
      maxRatio = Math.max(maxRatio, spent / b.monthly_limit);
    }
    if (maxRatio >= 1) {
      return {
        mood: 'panic' as CatMood,
        title: '🙀 ¡Miau! Se pasaron en una categoría',
        desc: 'Toca frenar un poquito en lo que queda del mes para volver al equilibrio.',
        tone: 'coral',
      };
    }
    if (maxRatio >= 0.8) {
      return {
        mood: 'alert' as CatMood,
        title: '😿 ¡Cuidado! Están cerca del límite',
        desc: 'Alguna categoría ya superó el 80% del presupuesto mensual.',
        tone: 'yellow',
      };
    }
    return {
      mood: 'love' as CatMood,
      title: '😻 ¡Gatos y gastos bajo control!',
      desc: 'Todas sus categorías con presupuesto van súper saludables este mes.',
      tone: 'mint',
    };
  }, [budgets, spentByCategory]);

  return (
    <section className="budgets-layout">
      {/* Reactive Cat Header Banner */}
      <div className={`cartoon-card budget-hero-banner tone-${overallStatus.tone}`}>
        <CatAvatar catId={mascotCat} size={74} mood={overallStatus.mood} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="panel-title">{overallStatus.title}</h2>
          <p className="panel-subtitle" style={{ marginTop: 4 }}>
            {overallStatus.desc}{' '}
            {isAllTime && (
              <strong>
                (Los presupuestos siempre se miden sobre {formatMonthLabel(activeMonthKey)}).
              </strong>
            )}
          </p>
        </div>
      </div>

      {/* Add / Update Budget Form */}
      <form className="cartoon-card panel-card budget-form-card" onSubmit={handleSubmit}>
        <div className="panel-header">
          <div className="panel-title-wrap">
            <ShieldAlert size={21} color="#FF5C8A" />
            <h3 className="panel-title">Definir tope mensual</h3>
          </div>
          <span className="count-pill">{formatMonthLabel(activeMonthKey)}</span>
        </div>

        <div className="budget-form-row">
          <div className="field" style={{ flex: 1.2 }}>
            <label htmlFor="bud-cat" className="field-label">
              Categoría de gasto
            </label>
            <select
              id="bud-cat"
              className="select"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="bud-limit" className="field-label">
              Límite del mes ({currency.symbol})
            </label>
            <input
              id="bud-limit"
              type="number"
              step="0.01"
              min="1"
              className="input"
              placeholder="Ej. 250.00"
              value={limitStr}
              onChange={(e) => setLimitStr(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-pink"
            style={{ alignSelf: 'flex-end', height: 48 }}
            disabled={saving}
          >
            {budgets.some((b) => b.category === selectedCat) ? <Save size={17} /> : <Plus size={17} />}
            {saving ? 'Guardando...' : 'Guardar tope'}
          </button>
        </div>
      </form>

      {/* Budget Cards Grid */}
      {budgets.length === 0 ? (
        <div className="cartoon-card panel-card">
          <div className="empty-state">
            <CatAvatar catId={mascotCat} size={64} mood="wink" />
            <h3>Todavía no tienen presupuestos por categoría</h3>
            <p>
              Elige arriba una categoría como <strong>Comida y Citas</strong> o{' '}
              <strong>Gustitos</strong> y ponle un límite mensual.
            </p>
          </div>
        </div>
      ) : (
        <div className="budget-cards-grid">
          {budgets.map((b) => {
            const cat = getCategoryOption(b.category);
            const spent = spentByCategory[b.category] ?? 0;
            const ratio = spent / b.monthly_limit;
            const pct = Math.round(ratio * 100);
            const clampedPct = Math.min(100, Math.max(0, pct));

            let mood: CatMood = 'happy';
            let statusText = `Quedan ${formatMoney(b.monthly_limit - spent, currencyCode)}`;
            let barColor = 'var(--mint)';
            let cardClass = 'budget-ok';

            if (ratio >= 1) {
              mood = 'panic';
              statusText = `¡Excedido por ${formatMoney(spent - b.monthly_limit, currencyCode)}!`;
              barColor = 'var(--danger)';
              cardClass = 'budget-over';
            } else if (ratio >= 0.8) {
              mood = 'alert';
              statusText = `¡Alerta! Solo quedan ${formatMoney(b.monthly_limit - spent, currencyCode)}`;
              barColor = 'var(--yellow-deep)';
              cardClass = 'budget-warn';
            }

            return (
              <article key={b.id} className={`cartoon-card budget-item-card ${cardClass}`}>
                <div className="budget-item-top">
                  <div className="goal-title-group">
                    <div className="tx-cat-badge" style={{ backgroundColor: cat.bg }}>
                      {cat.emoji}
                    </div>
                    <div>
                      <div className="tx-title">{cat.label}</div>
                      <div className="goal-numbers">
                        <strong>{formatMoney(spent, currencyCode)}</strong> /{' '}
                        {formatMoney(b.monthly_limit, currencyCode)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CatAvatar catId={mascotCat} size={46} mood={mood} />
                    <button
                      type="button"
                      className="tx-action-btn delete"
                      title="Quitar presupuesto"
                      onClick={() => onDeleteBudget(b)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="goal-progress-track">
                  <div
                    className="goal-progress-fill"
                    style={{
                      width: `${Math.max(4, clampedPct)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                <div className="goal-footer">
                  <span className="budget-status-text">{statusText}</span>
                  <span className="count-pill">{pct}%</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
