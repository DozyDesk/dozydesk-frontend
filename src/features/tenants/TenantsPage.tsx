import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdChevronRight, MdPeople, MdPersonAdd } from 'react-icons/md';
import { useSearchParams } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { Avatar, EmptyState, PageHeader, Pager, SearchBox } from '../../components/ui';
import { useConfirm } from '../../components/useConfirm';
import { api } from '../../lib/api';
import { rupees } from '../../lib/format';
import { useOwnerContext } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';
import { AddTenantForm } from './AddTenantForm';
import { StatusBadge, TenantPanel } from './TenantPanel';
import type { NoticeAction, Tenant } from './types';

export function TenantsPage() {
  const { t } = useTranslation();
  const { property } = useOwnerContext();
  const [params] = useSearchParams();
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdPeople />} text={t('tenantsAfterActivation')} />;
  }
  // A new "open" from quick search starts the page again with that tenant shown.
  return <Tenants key={`${property.id}-${params.get('open') ?? ''}`} propertyId={property.id} />;
}

function Tenants({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const startBed = Number(params.get('bed')) || undefined;
  const [adding, setAdding] = useState(startBed !== undefined || params.has('add'));
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(Number(params.get('open')) || undefined);
  const [failed, setFailed] = useState(false);
  const { ask, confirmBox } = useConfirm();
  const { data, error, reload } = useLoad<{ results: Tenant[]; total_pages: number }>(
    `/management/properties/users?page_number=${page}&page_size=20`,
    { property_id: propertyId, role: 'tenant', search },
  );
  const opened = data?.results.find((x) => x.id === openId);

  const closeForm = () => {
    setAdding(false);
    setParams(
      (p) => {
        for (const key of ['add', 'room', 'bed']) p.delete(key);
        return p;
      },
      { replace: true },
    );
  };

  async function notice(tenant: Tenant, action: NoticeAction) {
    if (!(await ask(t(`confirm_${action}`, { name: tenant.name })))) return;
    setFailed(false);
    try {
      await api.post('/management/properties/notice-period', {
        property_id: propertyId,
        user_id: tenant.id,
        action,
      });
      if (action === 'complete') setOpenId(undefined);
      reload();
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="page">
      <PageHeader title={t('navTenants')} subtitle={t('tenantsHint')} Icon={MdPeople}>
        <button type="button" className="button" onClick={() => setAdding(true)}>
          <MdPersonAdd aria-hidden /> {t('addTenant')}
        </button>
      </PageHeader>

      <div className="toolbar">
        <SearchBox
          label={t('searchTenant')}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>

      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.results.length === 0 ? (
        <EmptyState icon={<MdPeople />} text={t('noTenants')} />
      ) : (
        <div className="card list tenants-list">
          <div className="list-head" aria-hidden>
            <span>{t('col_tenant')}</span>
            <span>{t('room')}</span>
            <span>{t('rentShort')}</span>
            <span>{t('status')}</span>
          </div>
          <ul>
            {data.results.map((tenant) => (
              <li key={tenant.id} className="row">
                <button type="button" className="row-link" onClick={() => setOpenId(tenant.id)}>
                  <Avatar name={tenant.name} />
                  <span className="row-title">
                    <strong>{tenant.name}</strong>
                    <span className="note">+91 {tenant.phone_number}</span>
                  </span>
                </button>
                <span className="cell">
                  {tenant.room_name
                    ? t('stays', {
                        room: tenant.room_name,
                        bed: tenant.bed_name.replace('Bed-', ''),
                      })
                    : t('noRoom')}
                </span>
                <span className="cell num">{rupees.format(tenant.rent_amount)}</span>
                <span className="cell">
                  <StatusBadge tenant={tenant} />
                </span>
                <MdChevronRight aria-hidden className="chev" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pager page={page} total={data?.total_pages ?? 1} onChange={setPage} />

      {opened && (
        <Modal title={t('col_tenant')} onClose={() => setOpenId(undefined)}>
          <TenantPanel tenant={opened} onNotice={(action) => void notice(opened, action)} />
        </Modal>
      )}

      {adding && (
        <Modal title={t('addTenant')} onClose={closeForm}>
          <AddTenantForm
            propertyId={propertyId}
            startRoom={Number(params.get('room')) || undefined}
            startBed={startBed}
            onDone={() => {
              closeForm();
              reload();
            }}
            onCancel={closeForm}
          />
        </Modal>
      )}
      {confirmBox}
    </div>
  );
}
