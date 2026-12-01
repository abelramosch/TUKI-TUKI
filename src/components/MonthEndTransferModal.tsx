'use client';

import React, { useState } from 'react';
import { X, PiggyBank, Sparkles, ArrowRight } from 'lucide-react';
import { formatMoney, formatMonthLabel, getCurrencyOption } from '@/lib/constants';
import type { CurrencyCode, SavingsGoal } from '@/lib/types';

interface MonthEndTransferModalProps {
  monthKey: string;
  availableSurplus: number;
  currencyCode: CurrencyCode;
  goals: SavingsGoal[];
  onClose: () => void;
  onConfirmTransfer: (params: {
    goalId: string | null;
    newGoalTitle?: string;
    amount: number;
    deductFromMonth: boolean;
    monthKey: string;
  }) => Promise<void> | void;
}

export function MonthEndTransferModal({
  monthKey,
  availableSurplus,
  currencyCode,
  goals,
  onClose,
  onConfirmTransfer,
}: MonthEndTransferModalProps) {
  const currency = getCurrencyOption(currencyCode);
  const roundedSurplus = Math.round(availableSurplus * 100) / 100;
  const halfSurplus = Math.round((roundedSurplus / 2) * 100) / 100;

  const [mode, setMode] = useState<'total' | 'half' | 'partial'>('total');
  const [partialStr, setPartialStr] = useState<string>(String(halfSurplus));
  const [selectedGoalId, setSelectedGoalId] = useState<string>(goals[0]?.id ?? '__new__');
  const [newGoalTitle, setNewGoalTitle] = useState('Ahorros del mes');
  const [deductFromMonth, setDeductFromMonth] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const computedAmount =
    mode === 'total'
      ? roundedSurplus
      : mode === 'half'
        ? halfSurplus
        : Math.round(Number(partialStr.replace(',', '.')) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!Number.isFinite(computedAmount) || computedAmount <= 0) {
      setError('Ingresa un monto mayor a 0 para transferir.');
      return;
    }
    if (computedAmount > roundedSurplus + 0.01) {
      setError(
        `El monto no puede superar el saldo disponible (${formatMoney(roundedSurplus, currencyCode)}).`
      );
      return;
    }
    if (selectedGoalId === '__new__' && !newGoalTitle.trim()) {
      setError('Ponle un nombre a tu nueva alcancía de ahorros.');
      return;
    }

    setSaving(true);
    try {
      await onConfirmTransfer({
        goalId: selectedGoalId === '__new__' ? null : selectedGoalId,
        newGoalTitle: selectedGoalId === '__new__' ? newGoalTitle.trim() : undefined,
        amount: computedAmount,
        deductFromMonth,
        monthKey,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo transferir el saldo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-box" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="transfer-modal-title" className="modal-title">
            <PiggyBank size={22} color="#FF5C8A" />
            Pasar saldo a ahorros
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

        <div className="surplus-highlight-box">
          <div style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase' }}>
            Saldo disponible de {formatMonthLabel(monthKey)}
          </div>
          <div className="surplus-big-val">
            {formatMoney(roundedSurplus, currencyCode)}
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
            ¿Cuánto quieren guardar en su tarro de ahorros?
          </div>
        </div>

        {/* Mode selector: Total / Mitad / Parcial */}
        <div className="field">
          <span className="field-label">Monto a transferir</span>
          <div className="transfer-mode-grid">
            <button
              type="button"
              className={`transfer-mode-btn ${mode === 'total' ? 'selected' : ''}`}
              onClick={() => setMode('total')}
            >
              <strong>Todo (100%)</strong>
              <span>{formatMoney(roundedSurplus, currencyCode)}</span>
            </button>
            <button
              type="button"
              className={`transfer-mode-btn ${mode === 'half' ? 'selected' : ''}`}
              onClick={() => setMode('half')}
            >
              <strong>Mitad (50%)</strong>
              <span>{formatMoney(halfSurplus, currencyCode)}</span>
            </button>
            <button
              type="button"
              className={`transfer-mode-btn ${mode === 'partial' ? 'selected' : ''}`}
              onClick={() => setMode('partial')}
            >
              <strong>Parcial</strong>
              <span>Elegir monto</span>
            </button>
          </div>
        </div>

        {mode === 'partial' && (
          <div className="field">
            <label htmlFor="transfer-partial-input" className="field-label">
              Monto parcial ({currency.code})
            </label>
            <div className="amount-input-wrap">
              <span className="amount-prefix">{currency.symbol}</span>
              <input
                id="transfer-partial-input"
                type="number"
                step="0.01"
                min="0.01"
                max={roundedSurplus}
                inputMode="decimal"
                className="input amount-input"
                value={partialStr}
                onChange={(e) => setPartialStr(e.target.value)}
                autoFocus
                required
              />
            </div>
          </div>
        )}

        {/* Choose Target Savings Jar */}
        <div className="field">
          <label htmlFor="transfer-goal-select" className="field-label">
            ¿A qué alcancía va el ahorro?
          </label>
          <select
            id="transfer-goal-select"
            className="select"
            value={selectedGoalId}
            onChange={(e) => setSelectedGoalId(e.target.value)}
          >
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.emoji} {g.title} ({formatMoney(g.current_amount, currencyCode)} /{' '}
                {formatMoney(g.target_amount, currencyCode)})
              </option>
            ))}
            <option value="__new__">✨ Crear nueva alcancía de ahorros...</option>
          </select>
        </div>

        {selectedGoalId === '__new__' && (
          <div className="field">
            <label htmlFor="transfer-new-goal" className="field-label">
              Nombre de la nueva alcancía
            </label>
            <input
              id="transfer-new-goal"
              type="text"
              className="input"
              placeholder="Ej. Ahorros fin de mes, Viaje..."
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              maxLength={50}
              required
            />
          </div>
        )}

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            fontWeight: 800,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={deductFromMonth}
            onChange={(e) => setDeductFromMonth(e.target.checked)}
            style={{ width: 18, height: 18, accentColor: '#18C59B' }}
          />
          Descontar este monto del saldo restante de {formatMonthLabel(monthKey)}
        </label>

        {error && <div className="notice-box notice-error">{error}</div>}

        <button type="submit" className="btn btn-mint btn-block" disabled={saving}>
          <Sparkles size={18} />
          {saving
            ? 'Transfiriendo...'
            : `Transferir ${Number.isFinite(computedAmount) && computedAmount > 0 ? formatMoney(computedAmount, currencyCode) : ''} al tarro`}
          <ArrowRight size={17} />
        </button>
      </form>
    </div>
  );
}
