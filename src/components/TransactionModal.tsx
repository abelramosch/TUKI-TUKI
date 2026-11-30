'use client';

import React, { useState } from 'react';
import { X, TrendingDown, TrendingUp, Save, PlusCircle } from 'lucide-react';
import { CATEGORIES, getCurrencyOption, todayISO } from '@/lib/constants';
import type { CurrencyCode, Transaction, TransactionType } from '@/lib/types';

export interface TransactionFormValues {
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  occurred_at: string;
  notes: string;
}

interface TransactionModalProps {
  currencyCode: CurrencyCode;
  initialTx?: Transaction | null;
  onClose: () => void;
  onSubmit: (values: TransactionFormValues) => Promise<void> | void;
}

export function TransactionModal({
  currencyCode,
  initialTx,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialTx?.type ?? 'expense');
  const [amountStr, setAmountStr] = useState<string>(
    initialTx ? String(initialTx.amount) : ''
  );
  const [title, setTitle] = useState<string>(initialTx?.title ?? '');
  const [category, setCategory] = useState<string>(
    initialTx?.category ?? (initialTx?.type === 'income' ? 'sueldo' : 'comida')
  );
  const [occurredAt, setOccurredAt] = useState<string>(
    initialTx?.occurred_at ?? todayISO()
  );
  const [notes, setNotes] = useState<string>(initialTx?.notes ?? '');
  const [error, setError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const currency = getCurrencyOption(currencyCode);
  const filteredCategories = CATEGORIES.filter((c) => c.type === type);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const validForNext = CATEGORIES.some((c) => c.id === category && c.type === nextType);
    if (!validForNext) {
      setCategory(nextType === 'income' ? 'sueldo' : 'comida');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = Number(amountStr.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Ingresa un monto mayor a 0.');
      return;
    }
    if (!title.trim()) {
      setError('Ponle un título corto (ej. "Supermercado" o "Cena").');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        type,
        amount: Math.round(parsed * 100) / 100,
        title: title.trim(),
        category,
        occurred_at: occurredAt || todayISO(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el movimiento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-box" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="tx-modal-title" className="modal-title">
            {initialTx ? '✏️ Editar movimiento' : '🐾 Nuevo movimiento'}
          </h2>
          <button
            type="button"
            className="btn btn-white btn-icon"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toggle Expense / Income */}
        <div className="type-toggle">
          <button
            type="button"
            className={`type-btn ${type === 'expense' ? 'active-expense' : ''}`}
            onClick={() => handleTypeSwitch('expense')}
          >
            <TrendingDown size={19} />
            Gasto
          </button>
          <button
            type="button"
            className={`type-btn ${type === 'income' ? 'active-income' : ''}`}
            onClick={() => handleTypeSwitch('income')}
          >
            <TrendingUp size={19} />
            Ingreso
          </button>
        </div>

        {/* Amount */}
        <div className="field">
          <label htmlFor="tx-amount" className="field-label">
            Monto ({currency.code})
          </label>
          <div className="amount-input-wrap">
            <span className="amount-prefix">{currency.symbol}</span>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              className="input amount-input"
              placeholder="0.00"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              autoFocus
              required
            />
          </div>
        </div>

        {/* Title & Date */}
        <div className="two-col-inputs">
          <div className="field">
            <label htmlFor="tx-title" className="field-label">
              Concepto
            </label>
            <input
              id="tx-title"
              type="text"
              className="input"
              placeholder={type === 'expense' ? 'Ej. Tacos, Luz, Cine...' : 'Ej. Quincena, Bono...'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="tx-date" className="field-label">
              Fecha
            </label>
            <input
              id="tx-date"
              type="date"
              className="input"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Categories */}
        <div className="field">
          <span className="field-label">Categoría</span>
          <div className="category-grid">
            {filteredCategories.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-choice ${isSelected ? 'selected' : ''}`}
                  style={{
                    backgroundColor: isSelected ? cat.bg : '#FFFFFF',
                  }}
                  onClick={() => setCategory(cat.id)}
                >
                  <span style={{ fontSize: '1.35rem', lineHeight: 1 }}>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note */}
        <div className="field">
          <label htmlFor="tx-notes" className="field-label">
            Nota para tu pareja (opcional)
          </label>
          <input
            id="tx-notes"
            type="text"
            className="input"
            placeholder="Ej. Compré también snacks para la peli"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={140}
          />
        </div>

        {error && <div className="notice-box notice-error">{error}</div>}

        <button
          type="submit"
          className={`btn btn-block ${type === 'income' ? 'btn-mint' : 'btn-pink'}`}
          disabled={saving}
        >
          {initialTx ? <Save size={18} /> : <PlusCircle size={18} />}
          {saving
            ? 'Guardando...'
            : initialTx
              ? 'Guardar cambios'
              : type === 'income'
                ? 'Añadir ingreso al fondo'
                : 'Registrar gasto compartido'}
        </button>
      </form>
    </div>
  );
}
