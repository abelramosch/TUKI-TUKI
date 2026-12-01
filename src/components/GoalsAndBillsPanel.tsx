'use client';

import React, { useState } from 'react';
import {
  PiggyBank,
  Repeat,
  Plus,
  Trash2,
  CheckCircle2,
  CalendarClock,
  Sparkles,
  Coins,
} from 'lucide-react';
import {
  CATEGORIES,
  formatMoney,
  formatMonthLabel,
  getCategoryOption,
  getCurrencyOption,
  GOAL_COLORS,
  GOAL_EMOJIS,
} from '@/lib/constants';
import type { CurrencyCode, RecurringExpense, SavingsGoal } from '@/lib/types';

interface GoalsAndBillsPanelProps {
  currencyCode: CurrencyCode;
  activeMonthKey: string; // YYYY-MM (used to mark fixed bills paid for that month)
  monthlySurplus: number;
  goals: SavingsGoal[];
  recurringExpenses: RecurringExpense[];
  onOpenMonthEndTransfer: () => void;
  onCreateGoal: (input: {
    title: string;
    emoji: string;
    target_amount: number;
    current_amount: number;
    color: string;
  }) => Promise<void> | void;
  onContributeGoal: (goal: SavingsGoal, deltaAmount: number) => Promise<void> | void;
  onDeleteGoal: (goal: SavingsGoal) => Promise<void> | void;
  onCreateFixedBill: (input: {
    title: string;
    amount: number;
    category: string;
    due_day: number;
  }) => Promise<void> | void;
  onPayFixedBill: (bill: RecurringExpense, monthKey: string) => Promise<void> | void;
  onDeleteFixedBill: (bill: RecurringExpense) => Promise<void> | void;
}

export function GoalsAndBillsPanel({
  currencyCode,
  activeMonthKey,
  monthlySurplus,
  goals,
  recurringExpenses,
  onOpenMonthEndTransfer,
  onCreateGoal,
  onContributeGoal,
  onDeleteGoal,
  onCreateFixedBill,
  onPayFixedBill,
  onDeleteFixedBill,
}: GoalsAndBillsPanelProps) {
  const currency = getCurrencyOption(currencyCode);
  const expenseCategories = CATEGORIES.filter((c) => c.type === 'expense');

  // New Goal form state
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalInitial, setGoalInitial] = useState('');
  const [goalEmoji, setGoalEmoji] = useState<string>('✈️');
  const [goalColor, setGoalColor] = useState<string>(GOAL_COLORS[0]);
  const [savingGoal, setSavingGoal] = useState(false);

  // Contribute inline state
  const [fundingGoalId, setFundingGoalId] = useState<string | null>(null);
  const [fundAmount, setFundAmount] = useState('');

  // New Fixed Bill form state
  const [showBillForm, setShowBillForm] = useState(false);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billCategory, setBillCategory] = useState('casa');
  const [billDay, setBillDay] = useState('5');
  const [savingBill, setSavingBill] = useState(false);
  const [payingBillId, setPayingBillId] = useState<string | null>(null);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget.replace(',', '.'));
    const initial = Number(goalInitial.replace(',', '.') || '0');
    if (!goalTitle.trim() || !Number.isFinite(target) || target <= 0) return;
    setSavingGoal(true);
    try {
      await onCreateGoal({
        title: goalTitle.trim(),
        emoji: goalEmoji,
        target_amount: Math.round(target * 100) / 100,
        current_amount: Math.max(0, Math.round((Number.isFinite(initial) ? initial : 0) * 100) / 100),
        color: goalColor,
      });
      setGoalTitle('');
      setGoalTarget('');
      setGoalInitial('');
      setShowGoalForm(false);
    } finally {
      setSavingGoal(false);
    }
  };

  const handleFundSubmit = async (goal: SavingsGoal, sign: 1 | -1) => {
    const val = Number(fundAmount.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    await onContributeGoal(goal, sign * Math.round(val * 100) / 100);
    setFundAmount('');
    setFundingGoalId(null);
  };

  const handleAddBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(billAmount.replace(',', '.'));
    const dueDay = Math.min(31, Math.max(1, parseInt(billDay, 10) || 1));
    if (!billTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    setSavingBill(true);
    try {
      await onCreateFixedBill({
        title: billTitle.trim(),
        amount: Math.round(amount * 100) / 100,
        category: billCategory,
        due_day: dueDay,
      });
      setBillTitle('');
      setBillAmount('');
      setBillDay('5');
      setShowBillForm(false);
    } finally {
      setSavingBill(false);
    }
  };

  const handlePayClick = async (bill: RecurringExpense) => {
    setPayingBillId(bill.id);
    try {
      await onPayFixedBill(bill, activeMonthKey);
    } finally {
      setPayingBillId(null);
    }
  };

  const totalSaved = goals.reduce((acc, g) => acc + g.current_amount, 0);
  const totalFixedMonthly = recurringExpenses.reduce((acc, b) => acc + b.amount, 0);
  const paidThisMonthCount = recurringExpenses.filter(
    (b) => b.last_paid_month === activeMonthKey
  ).length;

  return (
    <section className="workspace-grid">
      {/* LEFT: Alcancías de Ahorro (Metas de ahorro en pareja) */}
      <div className="cartoon-card panel-card">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <PiggyBank size={22} color="#FF5C8A" />
            <h2 className="panel-title">Alcancías de Ahorro</h2>
            <span className="count-pill">{goals.length}</span>
          </div>
          <button
            type="button"
            className="btn btn-pink btn-sm"
            onClick={() => setShowGoalForm((v) => !v)}
          >
            <Plus size={15} />
            {showGoalForm ? 'Cerrar' : 'Nueva meta'}
          </button>
        </div>

        <p className="panel-subtitle">
          Ahorren juntos para sus sueños. Total acumulado:{' '}
          <strong>{formatMoney(totalSaved, currencyCode)}</strong>
        </p>

        {monthlySurplus > 0 && (
          <div className="surplus-inline-cta">
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                🪙 Saldo disponible en {formatMonthLabel(activeMonthKey)}:{' '}
                <strong>{formatMoney(monthlySurplus, currencyCode)}</strong>
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                ¿Quieren guardar una parte o todo en el tarro de ahorros?
              </div>
            </div>
            <button
              type="button"
              className="btn btn-mint btn-sm"
              onClick={onOpenMonthEndTransfer}
            >
              <Coins size={15} />
              Transferir saldo
            </button>
          </div>
        )}

        {showGoalForm && (
          <form className="inline-form-box" onSubmit={handleAddGoal}>
            <div className="field">
              <label htmlFor="goal-title" className="field-label">
                Nombre de la meta
              </label>
              <input
                id="goal-title"
                type="text"
                className="input"
                placeholder="Ej. Viaje a la playa, Mudanza..."
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                maxLength={50}
                required
              />
            </div>

            <div className="two-col-inputs">
              <div className="field">
                <label htmlFor="goal-target" className="field-label">
                  Objetivo ({currency.symbol})
                </label>
                <input
                  id="goal-target"
                  type="number"
                  step="0.01"
                  min="1"
                  className="input"
                  placeholder="1000"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="goal-initial" className="field-label">
                  Ahorrado ya ({currency.symbol})
                </label>
                <input
                  id="goal-initial"
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  placeholder="0"
                  value={goalInitial}
                  onChange={(e) => setGoalInitial(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <span className="field-label">Ícono y color</span>
              <div className="emoji-picker-row">
                {GOAL_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`mini-pill-pick ${goalEmoji === em ? 'selected' : ''}`}
                    onClick={() => setGoalEmoji(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="emoji-picker-row" style={{ marginTop: 6 }}>
                {GOAL_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Color ${col}`}
                    className={`color-swatch-pick ${goalColor === col ? 'selected' : ''}`}
                    style={{ backgroundColor: col }}
                    onClick={() => setGoalColor(col)}
                  />
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-mint btn-block btn-sm" disabled={savingGoal}>
              <Sparkles size={16} />
              {savingGoal ? 'Creando...' : 'Crear alcancía compartida'}
            </button>
          </form>
        )}

        {goals.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: '2.4rem' }}>🐷✨</span>
            <h3>¡Creen su primera alcancía en pareja!</h3>
            <p>
              Pueden ahorrar para un viaje, mudanza, mascotas o un fondo de emergencia y ver cómo se
              llena juntos.
            </p>
          </div>
        ) : (
          <div className="goals-list">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100));
              const completed = goal.current_amount >= goal.target_amount;
              const remaining = Math.max(0, goal.target_amount - goal.current_amount);
              const isFunding = fundingGoalId === goal.id;

              return (
                <article key={goal.id} className={`goal-card ${completed ? 'goal-done' : ''}`}>
                  <div className="goal-card-top">
                    <div className="goal-title-group">
                      <span
                        className="tx-cat-badge"
                        style={{ backgroundColor: completed ? 'var(--mint-soft)' : 'var(--cream)' }}
                      >
                        {goal.emoji}
                      </span>
                      <div>
                        <div className="tx-title">{goal.title}</div>
                        <div className="goal-numbers">
                          <strong>{formatMoney(goal.current_amount, currencyCode)}</strong> de{' '}
                          {formatMoney(goal.target_amount, currencyCode)}
                        </div>
                      </div>
                    </div>

                    <div className="tx-actions">
                      <span
                        className="count-pill"
                        style={{
                          backgroundColor: completed ? 'var(--mint)' : 'var(--yellow)',
                          color: completed ? '#FFFFFF' : 'var(--ink)',
                        }}
                      >
                        {completed ? '🎉 ¡100%!' : `${pct}%`}
                      </span>
                      <button
                        type="button"
                        className="tx-action-btn delete"
                        title="Eliminar meta"
                        onClick={() => onDeleteGoal(goal)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Animated Cat Piggy Progress Bar */}
                  <div className="goal-progress-track">
                    <div
                      className="goal-progress-fill"
                      style={{
                        width: `${Math.max(4, pct)}%`,
                        backgroundColor: completed ? 'var(--mint)' : goal.color,
                      }}
                    />
                  </div>

                  <div className="goal-footer">
                    <span className="goal-remaining">
                      {completed
                        ? '🐱 ¡Lo lograron juntos!'
                        : `Faltan ${formatMoney(remaining, currencyCode)}`}
                    </span>

                    {!isFunding ? (
                      <button
                        type="button"
                        className="btn btn-yellow btn-sm"
                        onClick={() => {
                          setFundingGoalId(goal.id);
                          setFundAmount('');
                        }}
                      >
                        <Coins size={15} />
                        Abonar / Retirar
                      </button>
                    ) : (
                      <div className="fund-inline-controls">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          className="input fund-input"
                          placeholder={`${currency.symbol}0`}
                          value={fundAmount}
                          onChange={(e) => setFundAmount(e.target.value)}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="btn btn-mint btn-sm"
                          onClick={() => handleFundSubmit(goal, 1)}
                        >
                          + Abonar
                        </button>
                        <button
                          type="button"
                          className="btn btn-white btn-sm"
                          onClick={() => handleFundSubmit(goal, -1)}
                        >
                          - Retirar
                        </button>
                        <button
                          type="button"
                          className="btn btn-white btn-sm"
                          onClick={() => setFundingGoalId(null)}
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT: Gastos Fijos del Mes */}
      <aside className="cartoon-card panel-card">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <Repeat size={22} color="#38B6FF" />
            <h2 className="panel-title">Gastos fijos del mes</h2>
            <span className="count-pill">
              {paidThisMonthCount}/{recurringExpenses.length}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sky btn-sm"
            onClick={() => setShowBillForm((v) => !v)}
          >
            <Plus size={15} />
            {showBillForm ? 'Cerrar' : 'Nuevo fijo'}
          </button>
        </div>

        <p className="panel-subtitle">
          Pagos repetitivos de <strong>{formatMonthLabel(activeMonthKey)}</strong> (total estimado:{' '}
          <strong>{formatMoney(totalFixedMonthly, currencyCode)}</strong>). Toca{' '}
          <strong>Pagado</strong> para registrarlo en un clic.
        </p>

        {showBillForm && (
          <form className="inline-form-box" onSubmit={handleAddBill}>
            <div className="field">
              <label htmlFor="bill-title" className="field-label">
                Nombre del pago fijo
              </label>
              <input
                id="bill-title"
                type="text"
                className="input"
                placeholder="Ej. Alquiler, Internet, Luz, Netflix..."
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
                maxLength={60}
                required
              />
            </div>

            <div className="two-col-inputs">
              <div className="field">
                <label htmlFor="bill-amount" className="field-label">
                  Monto ({currency.symbol})
                </label>
                <input
                  id="bill-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input"
                  placeholder="50.00"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="bill-day" className="field-label">
                  Día de pago (1–31)
                </label>
                <input
                  id="bill-day"
                  type="number"
                  min="1"
                  max="31"
                  className="input"
                  value={billDay}
                  onChange={(e) => setBillDay(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="bill-cat" className="field-label">
                Categoría
              </label>
              <select
                id="bill-cat"
                className="select"
                value={billCategory}
                onChange={(e) => setBillCategory(e.target.value)}
              >
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-pink btn-block btn-sm" disabled={savingBill}>
              <CalendarClock size={16} />
              {savingBill ? 'Guardando...' : 'Guardar gasto fijo'}
            </button>
          </form>
        )}

        {recurringExpenses.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: '2.3rem' }}>📅🐾</span>
            <h3>Sin gastos fijos aún</h3>
            <p>
              Guarda aquí el alquiler, internet, luz o suscripciones para pagarlos cada mes con un
              solo toque.
            </p>
          </div>
        ) : (
          <div className="tx-list">
            {recurringExpenses.map((bill) => {
              const cat = getCategoryOption(bill.category);
              const isPaid = bill.last_paid_month === activeMonthKey;
              return (
                <article
                  key={bill.id}
                  className={`tx-item ${isPaid ? 'bill-paid-row' : ''}`}
                >
                  <div className="tx-left">
                    <div className="tx-cat-badge" style={{ backgroundColor: cat.bg }}>
                      {cat.emoji}
                    </div>
                    <div className="tx-info">
                      <div className="tx-title">{bill.title}</div>
                      <div className="tx-meta">
                        <span>Día {bill.due_day} de cada mes</span>
                        <span>• {cat.label}</span>
                      </div>
                    </div>
                  </div>

                  <div className="tx-right">
                    <div className="tx-amount tx-amount-expense">
                      {formatMoney(bill.amount, currencyCode)}
                    </div>
                    <div className="tx-actions">
                      {isPaid ? (
                        <span className="paid-badge">
                          <CheckCircle2 size={14} /> Pagado
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-mint btn-sm"
                          style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                          disabled={payingBillId === bill.id}
                          onClick={() => handlePayClick(bill)}
                        >
                          <CheckCircle2 size={14} />
                          {payingBillId === bill.id ? '...' : 'Pagado'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="tx-action-btn delete"
                        title="Eliminar gasto fijo"
                        onClick={() => onDeleteFixedBill(bill)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </aside>
    </section>
  );
}
