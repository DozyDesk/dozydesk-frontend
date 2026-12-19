import type { TFunction } from 'i18next';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdAccountBalance,
  MdAddHome,
  MdApartment,
  MdCampaign,
  MdManageAccounts,
  MdRestaurantMenu,
  MdBed,
  MdCurrencyRupee,
  MdDashboard,
  MdMeetingRoom,
  MdMoreHoriz,
  MdPeople,
  MdPerson,
  MdSettings,
} from 'react-icons/md';
import { Link, Outlet, useLocation } from 'react-router';
import { AppShell, type NavItem } from '../../components/AppShell';
import { CommandPalette, type PaletteItem } from '../../components/CommandPalette';
import { LoadState } from '../../components/LoadState';
import { ProfileMenu } from '../../components/ProfileMenu';
import { PropertyPicker } from '../../components/PropertyPicker';
import { EmptyState } from '../../components/ui';
import { api } from '../../lib/api';
import { permissions, type OwnerContext, type Property } from '../../lib/ownerContext';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';

/** Pages that work before the owner has any property. */
const NO_PROPERTY_PAGES = ['/properties', '/more', '/settings'];

interface Found {
  results: { id: number; name: string; room_name?: string; floor?: number }[];
}

/** Finds tenants and rooms of the chosen property for quick search. */
async function searchProperty(
  propertyId: number | undefined,
  t: TFunction,
  query: string,
): Promise<PaletteItem[]> {
  if (!propertyId) return [];
  const [tenants, rooms] = await Promise.all([
    api.post<Found>('/management/properties/users?page_number=1&page_size=5', {
      property_id: propertyId,
      role: 'tenant',
      search: query,
    }),
    api.post<Found>('/management/properties/rooms?page_number=1&page_size=5', {
      property_id: propertyId,
      search_query: query,
      filters: {},
    }),
  ]);
  return [
    ...tenants.results.map((x) => ({
      key: `tenant-${x.id}`,
      label: x.name,
      hint: x.room_name ? t('roomTitle', { name: x.room_name }) : undefined,
      Icon: MdPerson,
      to: `/tenants?search=${encodeURIComponent(x.name)}&open=${x.id}`,
      group: t('navTenants'),
    })),
    ...rooms.results.map((x) => ({
      key: `room-${x.id}`,
      label: t('roomTitle', { name: x.name }),
      hint: x.floor ? t('floorNumber', { floor: x.floor }) : undefined,
      Icon: MdMeetingRoom,
      to: `/rooms?search=${encodeURIComponent(x.name)}&open=${x.id}`,
      group: t('navRooms'),
    })),
  ];
}

export function OwnerLayout() {
  const { t } = useTranslation();
  const { data, error, reload } = useLoad<Property[]>('/management/properties/my');
  const [chosen, setChosen] = useState<number>();
  const { pathname } = useLocation();
  const role = useSession((s) => s.user?.role);
  const properties = data?.filter((p) => p.my_role === 'owner' || p.my_role === 'manager');
  const property = properties?.find((p) => p.id === chosen) ?? properties?.[0];
  const open = NO_PROPERTY_PAGES.some((page) => pathname.startsWith(page));
  const can = permissions(property?.my_role ?? (role === 'manager' ? 'manager' : 'owner'));

  const nav: NavItem[] = [
    { to: '/', label: t('navHome'), Icon: MdDashboard },
    { to: '/rooms', label: t('navRooms'), Icon: MdBed },
    { to: '/tenants', label: t('navTenants'), Icon: MdPeople },
    { to: '/money', label: t('navMoney'), Icon: MdCurrencyRupee },
    { to: '/more', label: t('navMore'), Icon: MdMoreHoriz },
  ];
  const footer: NavItem[] = [{ to: '/settings', label: t('settings'), Icon: MdSettings }];

  const pages: PaletteItem[] = [
    ...nav,
    ...footer,
    ...(can.manageManagers
      ? [{ to: '/managers', label: t('managers'), Icon: MdManageAccounts }]
      : []),
    { to: '/bank', label: t('bankDetails'), Icon: MdAccountBalance },
    { to: '/food', label: t('foodMenu'), Icon: MdRestaurantMenu },
    { to: '/announcements', label: t('announcements'), Icon: MdCampaign },
    ...(can.manageProperties
      ? [
          { to: '/properties', label: t('myProperties'), Icon: MdApartment },
          { to: '/properties/new', label: t('addProperty'), Icon: MdAddHome },
        ]
      : []),
  ].map(({ to, label, Icon }) => ({ key: to, to, label, Icon, group: t('pages') }));

  const propertyId = property?.is_active ? property.id : undefined;

  const topbar = (
    <>
      {properties && property ? (
        <PropertyPicker
          properties={properties}
          value={property}
          onChange={setChosen}
          manage={can.manageProperties}
        />
      ) : (
        <span />
      )}
      <div className="topbar-end">
        <CommandPalette
          placeholder={t('searchPlaceholder')}
          pages={pages}
          search={(query) => searchProperty(propertyId, t, query)}
        />
        <ProfileMenu role={t(can.owner ? 'role_owner' : 'role_manager')} />
      </div>
    </>
  );

  return (
    <AppShell nav={nav} footer={footer} topbar={topbar}>
      {!properties ? (
        <LoadState error={error} onRetry={reload} />
      ) : !property && !open ? (
        <EmptyState
          icon={<MdAddHome />}
          text={t(role === 'manager' ? 'noPropertyManager' : 'noProperty')}
        >
          {role !== 'manager' && (
            <Link to="/properties/new" className="button">
              {t('addProperty')}
            </Link>
          )}
        </EmptyState>
      ) : (
        <Outlet
          context={
            {
              properties,
              property,
              onSaved: (id) => {
                setChosen(id);
                reload();
              },
              can,
            } satisfies OwnerContext
          }
        />
      )}
    </AppShell>
  );
}
