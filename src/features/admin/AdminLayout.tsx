import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { MdApartment, MdDashboard, MdPeople, MdPerson, MdSettings, MdShield } from 'react-icons/md';
import { Outlet } from 'react-router';
import { AppShell, type NavItem } from '../../components/AppShell';
import { CommandPalette, type PaletteItem } from '../../components/CommandPalette';
import { ProfileMenu } from '../../components/ProfileMenu';
import { api } from '../../lib/api';
import type { Owner, PropertyPage } from './types';

export function AdminLayout() {
  const { t } = useTranslation();
  const nav: NavItem[] = [
    { to: '/', label: t('navDashboard'), Icon: MdDashboard },
    { to: '/properties', label: t('navProperties'), Icon: MdApartment },
    { to: '/owners', label: t('navOwners'), Icon: MdPeople },
  ];
  const footer: NavItem[] = [{ to: '/settings', label: t('settings'), Icon: MdSettings }];
  const pages: PaletteItem[] = [...nav, ...footer].map(({ to, label, Icon }) => ({
    key: to,
    to,
    label,
    Icon,
    group: t('pages'),
  }));

  const search = useCallback(
    async (query: string): Promise<PaletteItem[]> => {
      const q = encodeURIComponent(query);
      const [properties, owners] = await Promise.all([
        api.get<PropertyPage>(`/management/admin/properties?search=${q}`),
        api.get<{ results: Owner[] }>(`/management/admin/owners?search=${q}`),
      ]);
      return [
        ...properties.results.slice(0, 5).map((p) => ({
          key: `property-${p.id}`,
          label: p.name,
          hint: `${p.owner_name} · ${p.city}`,
          Icon: MdApartment,
          to: `/properties?search=${encodeURIComponent(p.name)}&open=${p.id}`,
          group: t('navProperties'),
        })),
        ...owners.results.slice(0, 5).map((o) => ({
          key: `owner-${o.id}`,
          label: o.full_name,
          hint: o.phone_number,
          Icon: MdPerson,
          to: `/properties?search=${encodeURIComponent(o.phone_number)}`,
          group: t('navOwners'),
        })),
      ];
    },
    [t],
  );

  const topbar = (
    <>
      <span className="badge brand">
        <MdShield aria-hidden /> {t('superAdmin')}
      </span>
      <div className="topbar-end">
        <CommandPalette placeholder={t('adminSearchPlaceholder')} pages={pages} search={search} />
        <ProfileMenu role={t('superAdmin')} />
      </div>
    </>
  );

  return (
    <AppShell nav={nav} footer={footer} subtitle={t('superAdmin')} topbar={topbar}>
      <Outlet />
    </AppShell>
  );
}
