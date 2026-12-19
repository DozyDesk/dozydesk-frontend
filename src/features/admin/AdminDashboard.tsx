import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdApartment,
  MdArrowForward,
  MdBed,
  MdCurrencyRupee,
  MdDashboard,
  MdHourglassTop,
  MdPeople,
  MdPerson,
  MdPowerSettingsNew,
} from 'react-icons/md';
import { Link } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { Kpi, Meter, PageHeader, SectionHead } from '../../components/ui';
import { rupees } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import { PropertyPanel } from './PropertyPanel';
import { PropertyTable } from './PropertyTable';
import type { AdminSummary, PropertyPage } from './types';

export function AdminDashboard() {
  const { t } = useTranslation();
  const summary = useLoad<AdminSummary>('/management/admin/summary');
  const waiting = useLoad<PropertyPage>('/management/admin/properties?status=waiting');
  const [openId, setOpenId] = useState<number>();
  const opened = waiting.data?.results.find((p) => p.id === openId);
  const s = summary.data;

  const reload = () => {
    summary.reload();
    waiting.reload();
  };

  return (
    <div className="page">
      <PageHeader title={t('navDashboard')} subtitle={t('adminSubtitle')} Icon={MdDashboard} />
      {!s ? (
        <LoadState error={summary.error} onRetry={summary.reload} />
      ) : (
        <div className="kpis">
          <Kpi
            label={t('kpi_waiting')}
            value={s.properties.waiting}
            Icon={MdHourglassTop}
            tone="amber"
            to="/properties?status=waiting"
            linkLabel={t('seeAll')}
          />
          <Kpi
            label={t('kpi_active')}
            value={s.properties.active}
            Icon={MdApartment}
            tone="green"
            to="/properties?status=active"
            linkLabel={t('seeAll')}
          />
          <Kpi
            label={t('kpi_inactive')}
            value={s.properties.inactive}
            Icon={MdPowerSettingsNew}
            tone="red"
            to="/properties?status=inactive"
            linkLabel={t('seeAll')}
          />
          <Kpi
            label={t('kpi_owners')}
            value={s.owners}
            Icon={MdPerson}
            tone="brand"
            to="/owners"
            linkLabel={t('seeAll')}
          />
          <Kpi
            label={t('kpi_beds')}
            value={t('bedsFilled', { taken: s.occupied_beds, total: s.beds })}
            Icon={MdBed}
            tone="brand"
          >
            <Meter value={s.occupied_beds} total={s.beds} />
          </Kpi>
          <Kpi label={t('kpi_tenants')} value={s.tenants} Icon={MdPeople} tone="brand" />
          <Kpi
            label={t('kpi_charge')}
            value={rupees.format(s.monthly_charge)}
            Icon={MdCurrencyRupee}
            tone="green"
          >
            <span className="note">{t('chargeNote')}</span>
          </Kpi>
        </div>
      )}

      <section className="stack-section">
        <SectionHead
          title={t('kpi_waiting')}
          Icon={MdHourglassTop}
          tone="amber"
          action={
            <Link className="link" to="/properties?status=waiting">
              {t('seeAll')} <MdArrowForward aria-hidden />
            </Link>
          }
        />
        {!waiting.data ? (
          <LoadState error={waiting.error} onRetry={waiting.reload} />
        ) : waiting.data.results.length === 0 ? (
          <p className="card note">{t('noWaiting')}</p>
        ) : (
          <PropertyTable properties={waiting.data.results} onOpen={(p) => setOpenId(p.id)} />
        )}
      </section>

      {opened && waiting.data && (
        <Modal title={opened.name} onClose={() => setOpenId(undefined)}>
          <PropertyPanel
            property={opened}
            defaultTerms={waiting.data.default_terms}
            onChanged={reload}
          />
        </Modal>
      )}
    </div>
  );
}
