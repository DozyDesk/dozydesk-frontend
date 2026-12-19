import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  MdAccountBalance,
  MdAddHome,
  MdApartment,
  MdCampaign,
  MdChevronRight,
  MdLogout,
  MdManageAccounts,
  MdMoreHoriz,
  MdRestaurantMenu,
  MdSettings,
} from 'react-icons/md';
import { Link } from 'react-router';
import { PageHeader } from '../../components/ui';
import { logout } from '../../lib/logout';
import { useOwnerContext } from '../../lib/ownerContext';

function Row({
  to,
  Icon,
  label,
  hint,
}: {
  to: string;
  Icon: IconType;
  label: string;
  hint?: string;
}) {
  return (
    <Link to={to}>
      <span className="menu-icon" aria-hidden>
        <Icon />
      </span>
      <span className="menu-text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <MdChevronRight aria-hidden />
    </Link>
  );
}

export function MorePage() {
  const { t } = useTranslation();
  const { can } = useOwnerContext();
  return (
    <div className="page narrow">
      <PageHeader title={t('navMore')} Icon={MdMoreHoriz} />
      <section className="card menu-list">
        <h2>{t('section_pg')}</h2>
        {can.manageManagers && (
          <Row
            to="/managers"
            Icon={MdManageAccounts}
            label={t('managers')}
            hint={t('managersHint')}
          />
        )}
        <Row to="/bank" Icon={MdAccountBalance} label={t('bankDetails')} hint={t('bankHint')} />
        <Row to="/food" Icon={MdRestaurantMenu} label={t('foodMenu')} hint={t('foodHint')} />
        <Row
          to="/announcements"
          Icon={MdCampaign}
          label={t('announcements')}
          hint={t('announcementsHint')}
        />
      </section>
      {can.manageProperties && (
        <section className="card menu-list">
          <h2>{t('section_property')}</h2>
          <Row to="/properties" Icon={MdApartment} label={t('myProperties')} />
          <Row to="/properties/new" Icon={MdAddHome} label={t('addProperty')} />
        </section>
      )}
      <section className="card menu-list">
        <h2>{t('section_app')}</h2>
        <Row to="/settings" Icon={MdSettings} label={t('settings')} />
        <button type="button" onClick={() => void logout()}>
          <span className="menu-icon red" aria-hidden>
            <MdLogout />
          </span>
          <span className="menu-text">
            <span>{t('logout')}</span>
          </span>
        </button>
      </section>
    </div>
  );
}
