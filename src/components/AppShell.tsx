import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight, MdMenu } from 'react-icons/md';
import { NavLink } from 'react-router';
import logo from '../assets/logo.png';

export interface NavItem {
  to: string;
  label: string;
  Icon: IconType;
}

const KEY = 'dozydesk-sidebar';

interface Props {
  nav: NavItem[];
  footer: NavItem[];
  /** Shown under the name in the sidebar, such as "Super admin". */
  subtitle?: string;
  topbar: ReactNode;
  children: ReactNode;
}

/** The frame of the app: a sidebar that collapses to icons, and a top bar. */
export function AppShell({ nav, footer, subtitle, topbar, children }: Props) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem(KEY);
    return saved ? saved === 'collapsed' : window.innerWidth < 1100;
  });
  // The sidebar slides in over the page on phones.
  const [drawer, setDrawer] = useState(false);

  const toggle = () => {
    localStorage.setItem(KEY, collapsed ? 'open' : 'collapsed');
    setCollapsed(!collapsed);
  };

  const link = ({ to, label, Icon }: NavItem) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/'}
      title={collapsed ? label : undefined}
      onClick={() => setDrawer(false)}
    >
      <Icon aria-hidden />
      <span className="label">{label}</span>
    </NavLink>
  );

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}${drawer ? ' drawer-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark">
            <img src={logo} alt="" />
          </span>
          <span className="label">
            <strong>DozyDesk</strong>
            {subtitle && <small>{subtitle}</small>}
          </span>
        </div>
        <p className="nav-label label">{t('menu')}</p>
        <nav aria-label={t('menu')}>{nav.map(link)}</nav>
        <div className="sidebar-foot">
          {footer.map(link)}
          <button
            type="button"
            className="collapse"
            aria-label={t(collapsed ? 'expandMenu' : 'collapseMenu')}
            title={t(collapsed ? 'expandMenu' : 'collapseMenu')}
            onClick={toggle}
          >
            {collapsed ? (
              <MdKeyboardDoubleArrowRight aria-hidden />
            ) : (
              <MdKeyboardDoubleArrowLeft aria-hidden />
            )}
            <span className="label">{t('collapseMenu')}</span>
          </button>
        </div>
      </aside>
      <div className="scrim" aria-hidden onClick={() => setDrawer(false)} />
      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-button menu-button"
            aria-label={t('openMenu')}
            onClick={() => setDrawer(true)}
          >
            <MdMenu aria-hidden />
          </button>
          {topbar}
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
