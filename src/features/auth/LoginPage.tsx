import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MdBed, MdCurrencyRupee, MdLock, MdPeople, MdPhoneIphone } from 'react-icons/md';
import { useSession } from '../../lib/session';
import { AnimatedLogo } from './AnimatedLogo';
import { checkAccount, loginWithOtp, loginWithPassword, resendOtp } from './authApi';
import { errorKey } from './errorKey';

type Step = 'phone' | 'password' | 'otp';

const PHONE = /^[6-9]\d{9}$/;
const RESEND_SECONDS = 60;

export function LoginPage() {
  const { t } = useTranslation();
  const signIn = useSession((s) => s.signIn);
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [secret, setSecret] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  function goTo(next: Step) {
    setStep(next);
    setSecret('');
    setShow(false);
    setError(null);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorKey(e, step));
    } finally {
      setBusy(false);
    }
  }

  function choose(next: 'password' | 'otp') {
    if (!PHONE.test(phone)) return setError('phoneInvalid');
    void run(async () => {
      await checkAccount(phone, next === 'otp');
      if (next === 'otp') setWait(RESEND_SECONDS);
      goTo(next);
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (step === 'phone') return choose('password');
    void run(async () => {
      const login = step === 'password' ? loginWithPassword : loginWithOtp;
      const { access, refresh, user } = await login(phone, secret);
      if (!['owner', 'admin', 'manager', 'tenant'].includes(user.role))
        return setError('errorGeneric');
      signIn({ access, refresh }, user);
    });
  }

  return (
    <main className="login">
      <div className="login-brand">
        <div className="login-glow" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="login-story">
          <div className="login-mark">
            <AnimatedLogo />
            <strong>DozyDesk</strong>
          </div>
          <h1>{t('loginHeadline')}</h1>
          <p className="lead">{t('tagline')}</p>
          <ul>
            {(
              [
                [MdBed, 'loginPoint1'],
                [MdPeople, 'loginPoint2'],
                [MdCurrencyRupee, 'loginPoint3'],
              ] as const
            ).map(([Icon, key]) => (
              <li key={key}>
                <span className="login-point-icon" aria-hidden>
                  <Icon />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="login-side">
        <form className="form login-card" onSubmit={submit} noValidate>
          <div className="login-head">
            <span className="icon-tile brand large" aria-hidden>
              {step === 'phone' ? <MdPhoneIphone /> : <MdLock />}
            </span>
            <h2>{t('welcome')}</h2>
            <p className="meta">{t('loginHint')}</p>
          </div>

          {step === 'phone' ? (
            <>
              <label htmlFor="phone">{t('phoneLabel')}</label>
              <div className="phone">
                <span className="phone-code">+91</span>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  autoFocus
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
            </>
          ) : (
            <>
              <p className="number">+91 {phone}</p>
              <label htmlFor="secret">
                {t(step === 'password' ? 'passwordLabel' : 'otpLabel')}
              </label>
              <input
                key={step}
                id="secret"
                type={step === 'password' && !show ? 'password' : 'text'}
                inputMode={step === 'otp' ? 'numeric' : undefined}
                autoComplete={step === 'password' ? 'current-password' : 'one-time-code'}
                autoFocus
                value={secret}
                onChange={(e) =>
                  setSecret(
                    step === 'otp' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value,
                  )
                }
              />
              {step === 'password' && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={show}
                    onChange={(e) => setShow(e.target.checked)}
                  />
                  {t('showPassword')}
                </label>
              )}
            </>
          )}

          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}

          <button
            className="button"
            disabled={busy || (step !== 'phone' && (step === 'otp' ? secret.length < 6 : !secret))}
          >
            {busy ? t('pleaseWait') : t(step === 'phone' ? 'usePassword' : 'login')}
          </button>

          {step === 'phone' && <p className="divider">{t('orDivider')}</p>}
          {step === 'phone' && (
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => choose('otp')}
            >
              {t('useOtp')}
            </button>
          )}
          {step === 'otp' && (
            <button
              type="button"
              className="button secondary"
              disabled={busy || wait > 0}
              onClick={() =>
                void run(async () => {
                  await resendOtp(phone);
                  setWait(RESEND_SECONDS);
                })
              }
            >
              {wait > 0 ? t('resendIn', { seconds: wait }) : t('resendOtp')}
            </button>
          )}
          {step !== 'phone' && (
            <button type="button" className="link" disabled={busy} onClick={() => goTo('phone')}>
              {t('changeNumber')}
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
