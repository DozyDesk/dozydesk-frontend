import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdAccountBalanceWallet,
  MdAddBox,
  MdBed,
  MdChevronRight,
  MdHourglassTop,
  MdLogout,
  MdNotificationsActive,
  MdPaid,
  MdPendingActions,
  MdPersonAdd,
  MdSavings,
  MdTrendingUp,
} from 'react-icons/md';
import { Link } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { IconTile, Kpi, Meter, PageHeader, Section, Segmented } from '../../components/ui';
import { rupees } from '../../lib/format';
import { useOwnerContext, type Property } from '../../lib/ownerContext';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import { AgreementCard } from './AgreementCard';
import { Complaints } from './Complaints';

interface Summary {
  month_collection: number;
  this_month_due: number;
  total_collection: number;
  all_time_due: number;
  total_deposit: number;
  pending_payment_approval: number;
  available_beds: number;
  tenant_on_notice: number;
}

interface SummaryResponse {
  property_summary: Summary;
  all_properties_summary: Summary;
}

function greetingKey() {
  const hour = new Date().getHours();
  return hour < 12 ? 'goodMorning' : hour < 17 ? 'goodAfternoon' : 'goodEvening';
}

export function HomePage() {
  const { t } = useTranslation();
  const { property, can } = useOwnerContext();
  if (!property) return null;
  // The backend answers "not found" for the figures of a property that is not active.
  if (!property.is_active) {
    return (
      <div className="page narrow">
        {can.owner ? (
          <AgreementCard key={property.id} property={property} />
        ) : (
          <p className="card">{t('propertyInactive')}</p>
        )}
      </div>
    );
  }
  return <ActiveHome key={property.id} property={property} />;
}

function ActiveHome({ property }: { property: Property }) {
  const { t, i18n } = useTranslation();
  const today = new Date().toLocaleDateString(`${i18n.language}-IN`, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const name = useSession((s) => s.user?.full_name.split(' ')[0]);
  const { properties, can } = useOwnerContext();
  const propertyCount = properties.length;
  const [scope, setScope] = useState<'one' | 'all'>('one');
  const { data, error, reload } = useLoad<SummaryResponse>(
    `/management/properties/${property.id}/summary`,
  );

  const header = (
    <PageHeader
      eyebrow={today}
      title={t('greetingName', { greeting: t(greetingKey()), name })}
      subtitle={
        scope === 'all' ? t('homeSubtitleAll') : t('homeSubtitle', { property: property.name })
      }
    >
      {propertyCount > 1 && can.seeMoney && (
        <Segmented
          label={t('property')}
          value={scope}
          onChange={setScope}
          options={[
            { value: 'one', label: t('thisProperty') },
            { value: 'all', label: t('allProperties') },
          ]}
        />
      )}
      {can.manageRooms && (
        <Link to="/rooms?add=1" className="button secondary">
          <MdAddBox aria-hidden /> {t('addRoom')}
        </Link>
      )}
      <Link to="/tenants?add=1" className="button">
        <MdPersonAdd aria-hidden /> {t('addTenant')}
      </Link>
    </PageHeader>
  );

  if (!data) {
    return (
      <div className="page">
        {header}
        <LoadState error={error} onRetry={reload} />
      </div>
    );
  }
  const s = scope === 'all' ? data.all_properties_summary : data.property_summary;
  const expected = (s.month_collection ?? 0) + (s.this_month_due ?? 0);
  const percent = expected ? Math.round((s.month_collection / expected) * 100) : 0;

  return (
    <div className="page">
      {header}
      {can.owner && <AgreementCard property={property} />}

      {s.pending_payment_approval > 0 && can.approvePayments && (
        <Link to="/money" className="alert">
          <MdNotificationsActive aria-hidden />
          <span>{t('waitingApproval', { count: s.pending_payment_approval })}</span>
          <span className="alert-action">
            {t('check')} <MdChevronRight aria-hidden />
          </span>
        </Link>
      )}

      {!can.seeMoney ? (
        <div className="kpis">
          <Kpi
            label={t('emptyBeds')}
            value={s.available_beds}
            Icon={MdBed}
            tone="green"
            to="/rooms"
            linkLabel={t('seeRooms')}
          />
          <Kpi
            label={t('kpi_waiting')}
            value={s.pending_payment_approval}
            Icon={MdHourglassTop}
            tone="amber"
          />
          <Kpi
            label={t('leavingSoon')}
            value={s.tenant_on_notice}
            Icon={MdLogout}
            tone="amber"
            to="/tenants"
            linkLabel={t('seeTenants')}
          />
        </div>
      ) : (
        <div className="kpis">
          <Kpi
            label={t('receivedThisMonth')}
            value={rupees.format(s.month_collection)}
            Icon={MdTrendingUp}
            tone="green"
          >
            <Meter value={s.month_collection} total={expected} tone="green" />
            <span className="note">
              {t('expectedThisMonth', { percent, total: rupees.format(expected) })}
            </span>
          </Kpi>
          <Kpi
            label={t('dueThisMonth')}
            value={rupees.format(s.this_month_due)}
            Icon={MdHourglassTop}
            tone="red"
            to="/money?tab=todo"
            linkLabel={t('seeUnpaid')}
          />
          <Kpi
            label={t('emptyBeds')}
            value={s.available_beds}
            Icon={MdBed}
            tone="green"
            to="/rooms"
            linkLabel={t('seeRooms')}
          />
          <Kpi
            label={t('leavingSoon')}
            value={s.tenant_on_notice}
            Icon={MdLogout}
            tone="amber"
            to="/tenants"
            linkLabel={t('seeTenants')}
          />
        </div>
      )}

      <div className="columns">
        <Complaints propertyId={property.id} />
        {can.seeMoney && (
          <Section title={t('moneyOverview')} Icon={MdAccountBalanceWallet}>
            <ul className="figure-list">
              {(
                [
                  [MdPaid, 'totalReceived', s.total_collection, 'green'],
                  [MdPendingActions, 'totalDue', s.all_time_due, 'red'],
                  [MdSavings, 'totalDeposit', s.total_deposit, 'brand'],
                ] as const
              ).map(([Icon, key, value, tone]) => (
                <li key={key}>
                  <IconTile Icon={Icon} tone={tone} />
                  <span>{t(key)}</span>
                  <strong>{rupees.format(value)}</strong>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  );
}
