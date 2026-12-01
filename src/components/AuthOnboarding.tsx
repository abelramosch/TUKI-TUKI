'use client';

import React, { useState } from 'react';
import {
  Heart,
  Sparkles,
  KeyRound,
  UserPlus,
  LogIn,
  Play,
  Link2,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import { CAT_AVATARS, CURRENCIES } from '@/lib/constants';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { CatAvatarId, CurrencyCode } from '@/lib/types';
import { CatAvatar } from './CatAvatar';

interface AuthOnboardingProps {
  /** Present when Supabase is configured and the user is already authenticated, waiting to create/join a couple */
  authenticatedUserId: string | null;
  authenticatedEmail?: string | null;
  initialInviteCode?: string;
  onSupabaseSpaceReady: () => Promise<void> | void;
  onStartDemo: (options: {
    coupleName: string;
    currency: CurrencyCode;
    partner1Name: string;
    partner1Cat: CatAvatarId;
    partner2Name: string;
    partner2Cat: CatAvatarId;
    seedSampleData: boolean;
  }) => void;
  onSignOut?: () => void;
}

export function AuthOnboarding({
  authenticatedUserId,
  authenticatedEmail,
  initialInviteCode = '',
  onSupabaseSpaceReady,
  onStartDemo,
  onSignOut,
}: AuthOnboardingProps) {
  // Supabase Auth form state
  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Couple setup state (shared between Supabase linking & Demo setup)
  const [spaceTab, setSpaceTab] = useState<'create' | 'join'>(
    initialInviteCode ? 'join' : 'create'
  );
  const [coupleName, setCoupleName] = useState('Mishi & Nube');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [myName, setMyName] = useState('Mishi');
  const [myCat, setMyCat] = useState<CatAvatarId>('naranja');
  const [partnerName, setPartnerName] = useState('Nube');
  const [partnerCat, setPartnerCat] = useState<CatAvatarId>('calico');
  const [inviteCode, setInviteCode] = useState(initialInviteCode.toUpperCase());
  const [seedSampleData, setSeedSampleData] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (err instanceof Error && err.message) return err.message;
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const m = (err as { message?: unknown }).message;
      if (typeof m === 'string' && m.trim()) return m;
    }
    if (typeof err === 'string' && err.trim()) return err;
    return fallback;
  };

  const formatAuthError = (raw: string): string => {
    const msg = raw.toLowerCase();
    if (msg.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos. Revísalos e inténtalo de nuevo.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o spam.';
    }
    if (msg.includes('user already registered')) {
      return 'Este correo ya tiene una cuenta. Cambia a la pestaña "Iniciar sesión".';
    }
    if (msg.includes('password should be at least')) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
      return 'Demasiados intentos seguidos. Espera un minuto e inténtalo de nuevo.';
    }
    if (
      msg.includes('does not exist') ||
      msg.includes('could not find the function') ||
      msg.includes('schema cache')
    ) {
      return 'Falta ejecutar supabase/schema.sql en el SQL Editor de tu proyecto Supabase.';
    }
    if (msg.includes('failed to fetch')) {
      return 'No se pudo conectar con Supabase. Revisa tu conexión o la URL en Vercel.';
    }
    return raw;
  };

  const handleSupabaseAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    try {
      if (authTab === 'signup') {
        const redirectBase =
          typeof window !== 'undefined'
            ? initialInviteCode
              ? `${window.location.origin}/?invite=${encodeURIComponent(initialInviteCode)}`
              : window.location.origin
            : undefined;

        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: redirectBase ? { emailRedirectTo: redirectBase } : undefined,
        });
        if (signUpErr) throw signUpErr;
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError('Este correo ya está registrado. Cambia a "Iniciar sesión".');
          return;
        }
        if (!data.session) {
          setInfoMsg(
            '¡Cuenta creada! Revisa tu correo para confirmar tu email y luego inicia sesión.'
          );
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Error de autenticación.');
      setError(formatAuthError(msg));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSupabaseSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    try {
      const catInfo = CAT_AVATARS.find((c) => c.id === myCat) ?? CAT_AVATARS[0];
      const { error: rpcErr } = await supabase.rpc('create_couple_space', {
        p_name: coupleName.trim() || 'Nuestro Nidito',
        p_currency: currency,
        p_display_name: myName.trim() || 'Michi',
        p_cat_avatar: myCat,
        p_accent_color: catInfo.accent,
      });
      if (rpcErr) throw rpcErr;
      await onSupabaseSpaceReady();
    } catch (err) {
      const msg = extractErrorMessage(err, 'No se pudo crear el espacio compartido.');
      setError(formatAuthError(msg));
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSupabaseSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const supabase = getSupabaseClient();
    if (!supabase) return;

    if (!inviteCode.trim()) {
      setError('Ingresa el código de 6 letras que te compartió tu pareja.');
      return;
    }

    setLoading(true);
    try {
      const catInfo = CAT_AVATARS.find((c) => c.id === myCat) ?? CAT_AVATARS[1];
      const { error: rpcErr } = await supabase.rpc('join_couple_by_code', {
        p_invite_code: inviteCode.trim().toUpperCase(),
        p_display_name: myName.trim() || 'Michi 2',
        p_cat_avatar: myCat,
        p_accent_color: catInfo.accent,
      });
      if (rpcErr) throw rpcErr;
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem('tuki_pending_invite');
          if (window.location.search.includes('invite=')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        } catch {
          // Ignore storage/history errors
        }
      }
      await onSupabaseSpaceReady();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Código no válido o espacio lleno.');
      setError(formatAuthError(msg));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDemoSpace = (e: React.FormEvent) => {
    e.preventDefault();
    onStartDemo({
      coupleName: coupleName.trim() || `${myName.trim() || 'Mishi'} & ${partnerName.trim() || 'Nube'}`,
      currency,
      partner1Name: myName.trim() || 'Mishi',
      partner1Cat: myCat,
      partner2Name: partnerName.trim() || 'Nube',
      partner2Cat: partnerCat,
      seedSampleData,
    });
  };

  return (
    <main className="onboarding-shell">
      <div className="onboarding-grid">
        {/* Left column: Hero cartoon showcase */}
        <section className="hero-showcase">
          <div className="brand-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/icon-cat.jpg"
              alt="Logo gatitos TUKI-TUKI"
              className="brand-icon"
            />
            <div>
              <div className="brand-title font-display">TUKI-TUKI</div>
              <div className="brand-sub">Gatos y gastos, todo bajo control. 🐾</div>
            </div>
          </div>

          <h1 className="hero-heading">
            Sus gastos e ingresos <span className="hero-highlight">enlazados en vivo</span>
          </h1>

          <p className="hero-desc">
            Un solo espacio adorable para los dos: cada vez que uno añade, edita o elimina un
            movimiento, el otro lo ve al instante con su gatito y su historial en vivo.
          </p>

          <div className="hero-art-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-cats.jpg"
              alt="Dos gatitos caricaturescos ahorrando juntos con una alcancía dorada"
              className="hero-art-img"
            />
          </div>

          <div className="feature-pills">
            <span className="feature-pill">
              <Heart size={16} color="#FF5C8A" fill="#FF5C8A" /> Enlace con código secreto
            </span>
            <span className="feature-pill">
              <Sparkles size={16} color="#F0A800" /> Alertas al añadir o quitar
            </span>
            <span className="feature-pill">
              <Coins size={16} color="#18C59B" /> Elige tu moneda al crear
            </span>
          </div>
        </section>

        {/* Right column: Interactive Onboarding / Auth / Space Creation */}
        <section className="cartoon-card onboarding-card">
          {/* CASE 1: Supabase configured & user already signed in -> Create or Join Couple */}
          {isSupabaseConfigured && authenticatedUserId ? (
            <>
              <div>
                <h2 style={{ fontSize: '1.45rem' }}>🐾 ¡Enlacen su nidito!</h2>
                <p style={{ color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.92rem' }}>
                  Sesión activa como <strong>{authenticatedEmail}</strong>. Crea tu espacio y elige
                  tu moneda, o únete con el código de tu pareja.
                </p>
              </div>

              <div className="mode-tabs">
                <button
                  type="button"
                  className={`mode-tab ${spaceTab === 'create' ? 'active' : ''}`}
                  onClick={() => {
                    setSpaceTab('create');
                    setError('');
                  }}
                >
                  ✨ Crear espacio
                </button>
                <button
                  type="button"
                  className={`mode-tab ${spaceTab === 'join' ? 'active' : ''}`}
                  onClick={() => {
                    setSpaceTab('join');
                    setError('');
                  }}
                >
                  💌 Tengo un código
                </button>
              </div>

              <form
                onSubmit={spaceTab === 'create' ? handleCreateSupabaseSpace : handleJoinSupabaseSpace}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                {spaceTab === 'create' ? (
                  <>
                    <div className="field">
                      <label htmlFor="sb-couple-name" className="field-label">
                        Nombre de su espacio de pareja
                      </label>
                      <input
                        id="sb-couple-name"
                        type="text"
                        className="input"
                        placeholder="Ej. Ana & Carlos · Nidito"
                        value={coupleName}
                        onChange={(e) => setCoupleName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="sb-currency" className="field-label">
                        Elige la moneda compartida
                      </label>
                      <select
                        id="sb-currency"
                        className="select"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                      >
                        {CURRENCIES.map((cur) => (
                          <option key={cur.code} value={cur.code}>
                            {cur.flag} {cur.name} ({cur.symbol})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="field">
                    <label htmlFor="sb-invite-code" className="field-label">
                      <KeyRound size={16} /> Código de invitación de tu pareja
                    </label>
                    <input
                      id="sb-invite-code"
                      type="text"
                      className="input"
                      placeholder="EJ. TUKI42"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      style={{
                        textTransform: 'uppercase',
                        letterSpacing: '0.16em',
                        fontSize: '1.25rem',
                        textAlign: 'center',
                      }}
                      maxLength={8}
                      required
                    />
                  </div>
                )}

                <div className="field">
                  <label htmlFor="sb-my-name" className="field-label">
                    Tu nombre o apodo
                  </label>
                  <input
                    id="sb-my-name"
                    type="text"
                    className="input"
                    placeholder="Ej. Abel, Vale, Mishi..."
                    value={myName}
                    onChange={(e) => setMyName(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <span className="field-label">Elige tu gatito</span>
                  <div className="cat-picker-grid">
                    {CAT_AVATARS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`cat-pick-btn ${myCat === cat.id ? 'selected' : ''}`}
                        onClick={() => setMyCat(cat.id)}
                      >
                        <CatAvatar catId={cat.id} size={42} mood={myCat === cat.id ? 'love' : 'happy'} />
                        <span className="cat-pick-name">{cat.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {error && <div className="notice-box notice-error">{error}</div>}

                <button type="submit" className="btn btn-pink btn-block" disabled={loading}>
                  <Link2 size={18} />
                  {loading
                    ? 'Enlazando...'
                    : spaceTab === 'create'
                      ? 'Crear nidito y generar código'
                      : 'Enlazarme con mi pareja'}
                </button>

                {onSignOut && (
                  <button type="button" className="btn btn-white btn-sm" onClick={onSignOut}>
                    Cambiar de cuenta
                  </button>
                )}
              </form>
            </>
          ) : isSupabaseConfigured ? (
            /* CASE 2: Supabase configured -> Sign Up or Log In */
            <>
              <div>
                <h2 style={{ fontSize: '1.45rem' }}>💖 Entrar a TUKI-TUKI</h2>
                <p style={{ color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.92rem' }}>
                  {initialInviteCode
                    ? `Tienes una invitación con el código ${initialInviteCode.toUpperCase()}. Crea tu cuenta o inicia sesión para enlazarte.`
                    : 'Cada uno crea su cuenta y luego se enlazan con un código secreto.'}
                </p>
              </div>

              <div className="mode-tabs">
                <button
                  type="button"
                  className={`mode-tab ${authTab === 'signup' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthTab('signup');
                    setError('');
                    setInfoMsg('');
                  }}
                >
                  Crear cuenta
                </button>
                <button
                  type="button"
                  className={`mode-tab ${authTab === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthTab('login');
                    setError('');
                    setInfoMsg('');
                  }}
                >
                  Iniciar sesión
                </button>
              </div>

              <form
                onSubmit={handleSupabaseAuth}
                style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}
              >
                <div className="field">
                  <label htmlFor="auth-email" className="field-label">
                    Correo electrónico
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    className="input"
                    placeholder="pareja@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="auth-password" className="field-label">
                    Contraseña
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    className="input"
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>

                {error && <div className="notice-box notice-error">{error}</div>}
                {infoMsg && <div className="notice-box notice-success">{infoMsg}</div>}

                <button type="submit" className="btn btn-pink btn-block" disabled={loading}>
                  {authTab === 'signup' ? <UserPlus size={18} /> : <LogIn size={18} />}
                  {loading
                    ? 'Conectando...'
                    : authTab === 'signup'
                      ? 'Crear mi cuenta'
                      : 'Entrar a mi nidito'}
                </button>
              </form>

              <div
                style={{
                  borderTop: '2.5px dashed var(--ink)',
                  paddingTop: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <button
                  type="button"
                  className="btn btn-yellow btn-block"
                  onClick={() =>
                    onStartDemo({
                      coupleName: 'Mishi & Nube',
                      currency: 'USD',
                      partner1Name: 'Mishi',
                      partner1Cat: 'naranja',
                      partner2Name: 'Nube',
                      partner2Cat: 'calico',
                      seedSampleData: true,
                    })
                  }
                >
                  <Play size={17} />
                  Probar primero en Modo Demo
                </button>
              </div>
            </>
          ) : (
            /* CASE 3: No Supabase env vars yet -> Let user customize couple + currency right away! */
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <h2 style={{ fontSize: '1.45rem' }}>🐾 Crea su espacio de pareja</h2>
                <p style={{ color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.9rem' }}>
                  Personaliza sus nombres, gatitos y <strong>moneda</strong> para empezar ahora
                  mismo.
                </p>
              </div>

              <form
                onSubmit={handleCreateDemoSpace}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <div className="two-col-inputs">
                  <div className="field">
                    <label htmlFor="demo-couple-name" className="field-label">
                      Nombre del nidito
                    </label>
                    <input
                      id="demo-couple-name"
                      type="text"
                      className="input"
                      placeholder="Ej. Abel & Sofi"
                      value={coupleName}
                      onChange={(e) => setCoupleName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="demo-currency" className="field-label">
                      Moneda
                    </label>
                    <select
                      id="demo-currency"
                      className="select"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    >
                      {CURRENCIES.map((cur) => (
                        <option key={cur.code} value={cur.code}>
                          {cur.flag} {cur.code} ({cur.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Partner 1 */}
                <div className="two-col-inputs">
                  <div className="field">
                    <label htmlFor="demo-p1" className="field-label">
                      Tu apodo (Gatito 1)
                    </label>
                    <input
                      id="demo-p1"
                      type="text"
                      className="input"
                      value={myName}
                      onChange={(e) => setMyName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="demo-p2" className="field-label">
                      Tu pareja (Gatito 2)
                    </label>
                    <input
                      id="demo-p2"
                      type="text"
                      className="input"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Quick Avatar pickers */}
                <div className="field">
                  <span className="field-label">Elige tu gatito ({myName || 'Gatito 1'})</span>
                  <div className="cat-picker-grid">
                    {CAT_AVATARS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`cat-pick-btn ${myCat === cat.id ? 'selected' : ''}`}
                        onClick={() => setMyCat(cat.id)}
                      >
                        <CatAvatar catId={cat.id} size={40} mood={myCat === cat.id ? 'love' : 'happy'} />
                        <span className="cat-pick-name">{cat.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">
                    Gatito de tu pareja ({partnerName || 'Gatito 2'})
                  </span>
                  <div className="cat-picker-grid">
                    {CAT_AVATARS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`cat-pick-btn ${partnerCat === cat.id ? 'selected' : ''}`}
                        onClick={() => setPartnerCat(cat.id)}
                      >
                        <CatAvatar
                          catId={cat.id}
                          size={40}
                          mood={partnerCat === cat.id ? 'wink' : 'happy'}
                        />
                        <span className="cat-pick-name">{cat.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={seedSampleData}
                    onChange={(e) => setSeedSampleData(e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: '#FF5C8A' }}
                  />
                  Incluir movimientos de ejemplo para explorar la app
                </label>

                <button type="submit" className="btn btn-pink btn-block">
                  <CheckCircle2 size={19} />
                  ¡Abrir nuestro nidito TUKI-TUKI!
                </button>

                <div className="notice-box notice-info">
                  <strong>Sincronización en la nube lista:</strong> ahora mismo estás en modo
                  interactivo local (con simulador de pareja y sync entre pestañas). Cuando pegues
                  tus claves de Supabase en <code>.env.local</code>, se activará el login real y el
                  enlace entre dos celulares automáticamente.
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
