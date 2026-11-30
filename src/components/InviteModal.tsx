'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Share2, Heart } from 'lucide-react';
import { CatAvatar } from './CatAvatar';
import type { CoupleMember, CoupleSpace } from '@/lib/types';

interface InviteModalProps {
  couple: CoupleSpace;
  members: CoupleMember[];
  isDemoMode: boolean;
  onClose: () => void;
}

export function InviteModal({ couple, members, isDemoMode, onClose }: InviteModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?invite=${couple.invite_code}`
      : `/?invite=${couple.invite_code}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(couple.invite_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Únete a ${couple.name} en TUKI-TUKI`,
          text: `¡Enlacemos nuestras finanzas en TUKI-TUKI! Usa nuestro código ${couple.invite_code} 🐾💖`,
          url: inviteUrl,
        });
      } catch {
        // User canceled native share
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box">
        <div className="modal-header">
          <h2 id="invite-modal-title" className="modal-title">
            <Heart size={22} color="#FF5C8A" fill="#FF5C8A" />
            Enlace de Pareja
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

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/invite-cats.jpg"
          alt="Dos gatitos enlazando su corazón con una llave dorada"
          className="invite-art"
        />

        <div className="invite-code-box">
          <span style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase' }}>
            Código secreto de {couple.name}
          </span>
          <div className="invite-code-value">{couple.invite_code}</div>
          <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
            Envíaselo a tu pareja para que ambos vean todo en vivo
          </span>
        </div>

        <div className="two-col-inputs">
          <button type="button" className="btn btn-white" onClick={handleCopyCode}>
            {copiedCode ? <Check size={17} /> : <Copy size={17} />}
            {copiedCode ? '¡Copiado!' : 'Copiar código'}
          </button>
          <button type="button" className="btn btn-pink" onClick={handleCopyLink}>
            {copiedLink ? <Check size={17} /> : <Share2 size={17} />}
            {copiedLink ? '¡Link copiado!' : 'Copiar enlace'}
          </button>
        </div>

        <button type="button" className="btn btn-mint btn-block" onClick={handleShare}>
          <Share2 size={18} />
          Enviar invitación por WhatsApp / Apps
        </button>

        {/* Linked members status */}
        <div
          style={{
            background: '#FFFFFF',
            border: '2.5px solid var(--ink)',
            borderRadius: '16px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span className="field-label">Gatitos en este nidito ({members.length}/2)</span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {members.map((m) => (
              <div key={m.id} className="author-tag" style={{ padding: '5px 12px 5px 6px' }}>
                <CatAvatar catId={m.cat_avatar} size={26} />
                <span>{m.display_name}</span>
              </div>
            ))}
          </div>
        </div>

        {isDemoMode && (
          <div className="notice-box notice-info">
            Estás en <strong>Modo Demo Local</strong>: abre otra pestaña con esta misma web o usa el
            botón <strong>Cambiar de gatito</strong> arriba para ver cómo se sincronizan los dos en
            tiempo real. Para enlazar dos celulares distintos, conecta tus claves de Supabase en{' '}
            <code>.env.local</code>.
          </div>
        )}
      </div>
    </div>
  );
}
