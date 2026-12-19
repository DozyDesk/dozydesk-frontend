import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdDarkMode, MdExpandMore, MdLogout, MdSettings } from 'react-icons/md';
import { Link } from 'react-router';
import { logout } from '../lib/logout';
import { useSession } from '../lib/session';
import { isDark, useTheme } from '../lib/theme';
import { Avatar } from './ui';

/** The person's name and role in the top bar; opens settings, dark mode and logout. */
export function ProfileMenu({ role }: { role: string }) {
  const { t } = useTranslation();
  const user = useSession((s) => s.user);
  const setTheme = useTheme((s) => s.setTheme);
  useTheme((s) => s.theme);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dark = isDark();
  const name = user?.full_name ?? '';

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="profile" ref={ref}>
      <button
        type="button"
        className="profile-button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Avatar name={name} />
        <span className="profile-text">
          <strong>{name}</strong>
          <small>{role}</small>
        </span>
        <MdExpandMore aria-hidden className="profile-caret" />
      </button>
      {open && (
        <div className="profile-menu" role="menu" aria-label={t('profile')}>
          <div className="profile-card">
            <Avatar name={name} large />
            <div>
              <strong>{name}</strong>
              <span className="meta">+91 {user?.phone_number}</span>
              <span className="badge brand">{role}</span>
            </div>
          </div>
          <Link role="menuitem" to="/settings" onClick={() => setOpen(false)}>
            <MdSettings aria-hidden />
            <span>{t('settings')}</span>
          </Link>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={dark}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            <MdDarkMode aria-hidden />
            <span>{t('darkMode')}</span>
            <span className={dark ? 'switch on' : 'switch'} aria-hidden />
          </button>
          <button type="button" role="menuitem" className="danger" onClick={() => void logout()}>
            <MdLogout aria-hidden />
            <span>{t('logout')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
