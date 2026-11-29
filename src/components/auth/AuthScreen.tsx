'use client';

import {ArrowLeft, ArrowRight, Check, CircleCheck, Eye, EyeOff, FileText, LockKeyhole, Mail, TriangleAlert, UserRoundPlus} from 'lucide-react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect, useId, useRef, useState, type FormEvent} from 'react';
import {brand} from '../../lib/brand';
import {ISSUER} from '../../lib/demo/clients';
import {ThemeToggle} from '../ui/Theme';

type Mode = 'login' | 'register' | 'recover' | 'expired';
type Stage = 'form' | 'sent' | 'mail' | 'new-password' | 'success' | 'expired';
const previewPassword = 'claveles de la sierra 2026';
const resendSeconds = 45;

function Password({label, value, onChange, create = false, hint, error}: {
  label: string; value: string; onChange: (next: string) => void; create?: boolean; hint?: string; error?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <input id={id} className="control" type={visible ? 'text' : 'password'} value={value} onChange={event => onChange(event.target.value)}
          autoComplete={create ? 'new-password' : 'current-password'} maxLength={128} required aria-invalid={error || undefined} aria-describedby={hint ? `${id}-hint` : undefined} />
        <button className="button icon-button" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {hint && <small id={`${id}-hint`} className={error ? 'error' : undefined}>{hint}</small>}
    </div>
  );
}

function LegalLinks() {
  return <><Link href="/terminos">Términos</Link> y el <Link href="/aviso-de-privacidad">Aviso de privacidad</Link></>;
}

const intro = {
  login: {title: 'Factura tus ventas con un mensaje.', text: 'Para florícolas de Villa Guerrero y Tenancingo. Si le falta un dato de tu cliente, el asistente te lo pregunta.'},
  register: {title: 'Empieza con tu próxima venta.', text: 'Prueba el recorrido con datos ficticios.'},
  recover: {title: 'Recupera tu acceso.', text: 'El enlace de recuperación te lleva a la pantalla para crear una contraseña nueva.'},
  expired: {title: 'Recupera tu acceso.', text: 'Puedes solicitar otro enlace y volver a intentarlo.'},
};

export function AuthScreen({mode, resetToken}: {mode: Mode; resetToken?: string}) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(resetToken ? 'new-password' : mode === 'expired' ? 'expired' : 'form');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [features, setFeatures] = useState<{available: boolean; signup?: boolean; emailDelivery?: boolean}>({available: false});
  const [sending, setSending] = useState(false);
  const [realMail, setRealMail] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const register = mode === 'register';
  const activeEmail = email.trim();
  const heading = stage === 'form' ? (mode === 'login' ? 'Inicia sesión' : register ? 'Crea tu cuenta' : '¿Olvidaste tu contraseña?')
    : stage === 'sent' ? (register ? 'Revisa tu correo' : 'Te mandamos un enlace')
      : stage === 'mail' ? 'Correo de ejemplo' : stage === 'new-password' ? 'Crea una contraseña nueva'
        : stage === 'expired' ? 'Este enlace ya no sirve' : register ? 'Cuenta de ejemplo confirmada' : 'Contraseña actualizada';

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/facturacion-demo', {cache: 'no-store', signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data) setFeatures(data); }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!deadline || stage !== 'sent') return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [deadline, stage]);

  useEffect(() => {
    if (stage !== 'form') headingRef.current?.focus();
  }, [stage]);

  function beginMail() {
    setPassword('');
    setConfirmation('');
    setDeadline(Date.now() + resendSeconds * 1000);
    setRemaining(resendSeconds);
    setStage('sent');
  }

  function advance(next: Stage) {
    setError('');
    setStage(next);
  }

  async function postAuth(endpoint: string, data: Record<string, string>) {
    const response = await fetch('/api/auth/' + endpoint, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data),
    });
    const result = await response.json();
    return {ok: response.ok, token: typeof result?.token === 'string', code: String(result?.code ?? '')};
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (register && (!name.trim() || password.length < 12 || !accepted)) {
      setError('Completa tu nombre, usa al menos 12 caracteres en la contraseña y acepta los términos de la prueba.');
      return;
    }
    if (features.available && (mode === 'login' || register || features.emailDelivery)) {
      setSending(true);
      try {
        if (mode === 'recover') {
          const account = await postAuth('request-password-reset', {email: activeEmail, redirectTo: window.location.origin + '/reset-password'});
          if (!account.ok) throw new Error('No pudimos solicitar el enlace. Intenta de nuevo.');
          setRealMail(true);
          beginMail();
          return;
        }
        const endpoint = register ? 'sign-up/email' : 'sign-in/email';
        const result = await postAuth(endpoint, register ? {name: name.trim(), email: activeEmail, password, callbackURL: window.location.origin + '/iniciar-sesion'} : {email: activeEmail, password});
        if (!result.ok) {
          if (register && !features.signup) throw new Error('El registro de cuentas demo está desactivado. Usa una cuenta de prueba existente.');
          if (result.code === 'EMAIL_NOT_VERIFIED') throw new Error('Confirma tu correo antes de iniciar sesión.');
          throw new Error(register ? 'No pudimos crear la cuenta. Revisa los datos o usa otro correo de prueba.' : 'El correo o la contraseña no coinciden.');
        }
        if (register && !result.token && features.emailDelivery) {
          setRealMail(true);
          beginMail();
        } else {
          router.replace('/demo');
        }
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : 'No pudimos completar la solicitud.');
      } finally {setSending(false);}
      return;
    }
    if (mode === 'login') {
      if (activeEmail.toLowerCase() === ISSUER.email && password === previewPassword) router.push('/demo');
      else setError('El correo o la contraseña no coinciden. Prueba con la cuenta de ejemplo.');
      return;
    }
    beginMail();
  }

  return (
    <div className={`auth-layout auth-${mode} auth-stage-${stage}`}>
      <section className="auth-intro" aria-label="Sobre FacturIA">
        <Link href="/" className="wordmark">{brand.name}</Link>
        <div className="stack auth-intro-copy">
          <p className="auth-display">{intro[mode].title}</p>
          <p className="muted">{intro[mode].text}</p>
          {register && <ul className="stack">
            <li><Check aria-hidden="true" /><span>Tu RFC y tu régimen fiscal<small>Están en tu constancia de situación fiscal.</small></span></li>
            <li><FileText aria-hidden="true" /><span>Una venta de ejemplo<small>Al final obtendrás una estructura demo.</small></span></li>
            <li><Mail aria-hidden="true" /><span>Un correo de prueba<small>Lo usarás para volver a entrar a tu espacio.</small></span></li>
          </ul>}
        </div>
      </section>
      <main className="auth-main">
        <div className="auth-top between"><Link href="/" className="wordmark">{brand.name}</Link><ThemeToggle /></div>
        <div className="auth-content stack">
          <header className="stack auth-heading">
            {(stage === 'sent' || stage === 'mail') && <span className="auth-symbol"><Mail aria-hidden="true" /></span>}
            {stage === 'expired' && <span className="auth-symbol"><TriangleAlert aria-hidden="true" /></span>}
            {stage === 'success' && <span className="auth-symbol success-text"><CircleCheck aria-hidden="true" /></span>}
            <h1 tabIndex={-1} ref={headingRef}>{heading}</h1>
            <p className="muted">Vista previa. Usa datos de ejemplo.</p>
          </header>
          {stage === 'form' && (
            <form className="stack auth-form" onSubmit={submit}>
              {register && <label className="field">Tu nombre<input className="control" type="text" autoComplete="off" value={name} onChange={event => setName(event.target.value)} required maxLength={100} /></label>}
              <label className="field">Correo<input className="control" type="email" autoComplete="off" required value={email} onChange={event => setEmail(event.target.value)} placeholder="ventas@floricolaejemplo.mx" maxLength={254} /></label>
              {mode !== 'recover' && <Password label="Contraseña" value={password} onChange={setPassword} create={register}
                hint={register ? (password.length >= 12 ? 'Tiene al menos 12 caracteres' : 'Mínimo 12 caracteres') : undefined} error={Boolean(error)} />}
              {mode === 'login' && <Link href="/recuperar-contrasena" className="auth-inline-link">¿Olvidaste tu contraseña?</Link>}
              {register && <label className="checkbox"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} required /><span>Acepto los <LegalLinks /> de esta prueba.</span></label>}
              {error && <p className="error" role="alert">{error}</p>}
              <button className="button primary" type="submit" disabled={sending}>{register ? <UserRoundPlus aria-hidden="true" /> : mode === 'recover' ? <Mail aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                {sending ? 'Un momento…' : register ? 'Crear cuenta' : mode === 'recover' ? 'Enviar enlace' : 'Iniciar sesión'}
              </button>
              {mode === 'login' && (features.available ? <Link className="button" href="/demo">Probar sin cuenta</Link> : <button className="button" type="button" onClick={() => { setEmail(ISSUER.email); setPassword(previewPassword); setError(''); }}>Usar cuenta de ejemplo</button>)}
              {mode === 'login' && <p className="auth-switch">¿Aún no tienes cuenta? <Link href="/crear-cuenta">Crear cuenta</Link></p>}
              {register && <p className="auth-switch">¿Ya tienes cuenta? <Link href="/iniciar-sesion">Inicia sesión</Link></p>}
              {mode === 'recover' && <Link className="auth-back" href="/iniciar-sesion"><ArrowLeft aria-hidden="true" />Volver a iniciar sesión</Link>}
            </form>
          )}
          {stage === 'sent' && realMail && <>
            <p>Revisa la bandeja de <strong>{activeEmail}</strong> para continuar. Si no ves el mensaje, revisa el correo no deseado.</p>
            <Link className="button" href="/iniciar-sesion">Volver a iniciar sesión</Link>
          </>}
          {stage === 'sent' && !realMail && <>
            <p>Simulamos el envío de un enlace a <strong>{activeEmail}</strong>.</p>
            <button type="button" className="button primary" onClick={() => advance('mail')}><Mail aria-hidden="true" />Abrir correo de ejemplo</button>
            <button type="button" className="button" disabled={remaining > 0} onClick={beginMail}>{remaining > 0 ? `Reenviar en 0:${String(remaining).padStart(2, '0')}` : 'Reenviar enlace'}</button>
            <button type="button" className="button text-button" onClick={() => advance('form')}>Usar otro correo</button>
          </>}
          {stage === 'mail' && <>
            <p>Para <strong>{activeEmail}</strong></p>
            <button className="button primary" type="button" onClick={() => advance(register ? 'success' : 'new-password')}>{register ? 'Confirmar correo' : 'Restablecer contraseña'}</button>
            {!register && <button className="button text-button" type="button" onClick={() => advance('expired')}>Ver enlace vencido</button>}
          </>}
          {stage === 'expired' && <>
            <p>El enlace de ejemplo ya venció o se usó. Puedes pedir otro.</p>
            {mode === 'recover'
              ? <button className="button primary" type="button" onClick={() => advance('form')}>Pedir un enlace nuevo</button>
              : <Link className="button primary" href="/recuperar-contrasena">Pedir un enlace nuevo</Link>}
            <Link className="auth-back" href="/iniciar-sesion"><ArrowLeft aria-hidden="true" />Volver a iniciar sesión</Link>
          </>}
          {stage === 'new-password' && (
            <form className="stack" onSubmit={async event => {
              event.preventDefault();
              if (password.length < 12 || password !== confirmation) {
                setError(password.length < 12 ? 'Usa al menos 12 caracteres.' : 'Las contraseñas no coinciden.');
                return;
              }
              if (resetToken) {
                setSending(true);
                try {
                  const result = await postAuth('reset-password', {token: resetToken, newPassword: password});
                  if (!result.ok) {advance('expired'); return;}
                } catch {setError('No pudimos actualizar la contraseña. Intenta de nuevo.'); return;}
                finally {setSending(false);}
              }
              setPassword(''); setConfirmation(''); advance('success');
            }}>
              {activeEmail && <p className="muted">Para {activeEmail}</p>}
              <Password label="Contraseña nueva" value={password} onChange={setPassword} create hint="Mínimo 12 caracteres" error={Boolean(error && password.length < 12)} />
              <Password label="Escríbela otra vez" value={confirmation} onChange={setConfirmation} create error={Boolean(error && password !== confirmation)} />
              {error && <p className="error" role="alert">{error}</p>}
              <button className="button primary" type="submit" disabled={sending}><LockKeyhole aria-hidden="true" />Guardar contraseña</button>
            </form>
          )}
          {stage === 'success' && <>
            <p>{register ? 'Completaste el registro simulado. Ya puedes probar el recorrido de facturación.' : resetToken ? 'Ya puedes iniciar sesión con tu contraseña nueva.' : 'Completaste el cambio simulado. Puedes volver a probar el inicio de sesión.'}</p>
            <Link className="button primary" href={register ? '/demo' : '/iniciar-sesion'}>{register ? 'Abrir demo' : 'Iniciar sesión'}</Link>
          </>}
        </div>
        <p className="note auth-bottom">{brand.demoNotice}</p>
      </main>
    </div>
  );
}
