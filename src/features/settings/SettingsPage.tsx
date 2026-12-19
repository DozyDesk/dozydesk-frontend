import { useTranslation } from 'react-i18next';
import {
  MdBadge,
  MdComputer,
  MdDarkMode,
  MdLightMode,
  MdLogout,
  MdPalette,
  MdPerson,
  MdPhone,
  MdSettings,
  MdTranslate,
} from 'react-icons/md';
import { LanguageList } from '../../components/LanguageList';
import { Avatar, PageHeader, Section, Segmented } from '../../components/ui';
import { logout } from '../../lib/logout';
import { useSession } from '../../lib/session';
import { useTheme, type Theme } from '../../lib/theme';

export function SettingsPage() {
  const { t } = useTranslation();
  const user = useSession((s) => s.user);
  const { theme, setTheme } = useTheme();
  const role = t(user?.role === 'admin' ? 'superAdmin' : `role_${user?.role ?? 'owner'}`);
  return (
    <div className="page narrow">
      <PageHeader title={t('settings')} Icon={MdSettings} />
      <Section title={t('profile')} Icon={MdPerson}>
        <div className="profile-summary">
          <Avatar name={user?.full_name ?? ''} large />
          <div>
            <strong>{user?.full_name}</strong>
            <span className="meta with-icon">
              <MdPhone aria-hidden /> +91 {user?.phone_number}
            </span>
            <span className="badge brand">
              <MdBadge aria-hidden /> {role}
            </span>
          </div>
        </div>
        <div>
          <button type="button" className="button danger" onClick={() => void logout()}>
            <MdLogout aria-hidden /> {t('logout')}
          </button>
        </div>
      </Section>
      <Section title={t('appearance')} Icon={MdPalette}>
        <Segmented<Theme>
          label={t('appearance')}
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: t('theme_light'), Icon: MdLightMode },
            { value: 'dark', label: t('theme_dark'), Icon: MdDarkMode },
            { value: 'system', label: t('theme_system'), Icon: MdComputer },
          ]}
        />
      </Section>
      <Section title={t('language')} Icon={MdTranslate}>
        <LanguageList />
      </Section>
    </div>
  );
}
