import { useTranslation } from 'react-i18next';
import {
  MdCampaign,
  MdDashboard,
  MdReceiptLong,
  MdReportProblem,
  MdRestaurantMenu,
  MdSettings,
} from 'react-icons/md';
import { Outlet, useLocation } from 'react-router';
import { AppShell, type NavItem } from '../../components/AppShell';
import { CommandPalette } from '../../components/CommandPalette';
import { LoadState } from '../../components/LoadState';
import { ProfileMenu } from '../../components/ProfileMenu';
import { PropertyPicker } from '../../components/PropertyPicker';
import { EmptyState } from '../../components/ui';
import { permissions, type OwnerContext, type Property } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';

/** The tenant's app: their rent, their PG's notices and food, and their complaints. */
export function TenantLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { data, error, reload } = useLoad<Property[]>('/management/properties/my');
  const property = data?.find((p) => p.my_role === 'tenant');

  const nav: NavItem[] = [
    { to: '/', label: t('navHome'), Icon: MdDashboard },
    { to: '/payments', label: t('navPayments'), Icon: MdReceiptLong },
    { to: '/food', label: t('foodMenu'), Icon: MdRestaurantMenu },
    { to: '/announcements', label: t('announcements'), Icon: MdCampaign },
    { to: '/complaints', label: t('navComplaints'), Icon: MdReportProblem },
  ];
  const footer: NavItem[] = [{ to: '/settings', label: t('settings'), Icon: MdSettings }];
  const pages = [...nav, ...footer].map(({ to, label, Icon }) => ({
    key: to,
    to,
    label,
    Icon,
    group: t('pages'),
  }));

  const topbar = (
    <>
      {property ? (
        <PropertyPicker properties={[property]} value={property} onChange={() => {}} />
      ) : (
        <span />
      )}
      <div className="topbar-end">
        <CommandPalette placeholder={t('searchPages')} pages={pages} />
        <ProfileMenu role={t('role_tenant')} />
      </div>
    </>
  );

  return (
    <AppShell nav={nav} footer={footer} topbar={topbar}>
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : !property && pathname !== '/settings' ? (
        <EmptyState icon={<MdDashboard />} text={t('noStay')} />
      ) : (
        <Outlet
          context={
            {
              properties: property ? [property] : [],
              property,
              onSaved: reload,
              can: permissions('tenant'),
            } satisfies OwnerContext
          }
        />
      )}
    </AppShell>
  );
}
