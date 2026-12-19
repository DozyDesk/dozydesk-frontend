import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdApartment } from 'react-icons/md';
import { useSearchParams } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { EmptyState, PageHeader, Pager, SearchBox, Segmented } from '../../components/ui';
import { useLoad } from '../../lib/useLoad';
import { PropertyPanel } from './PropertyPanel';
import { PropertyTable } from './PropertyTable';
import type { PropertyPage, Status } from './types';

type Filter = Status | 'all';
const FILTERS: Filter[] = ['all', 'waiting', 'active', 'inactive'];

export function AdminProperties() {
  const [params] = useSearchParams();
  // Quick search links start the page again with their search and property.
  return <Properties key={`${params.get('open') ?? ''}-${params.get('search') ?? ''}`} />;
}

function Properties() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const status = FILTERS.find((f) => f === params.get('status')) ?? 'all';
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(Number(params.get('open')) || undefined);
  const { data, error, reload } = useLoad<PropertyPage>(
    `/management/admin/properties?page_number=${page}&search=${encodeURIComponent(search)}${
      status === 'all' ? '' : `&status=${status}`
    }`,
  );
  const opened = data?.results.find((p) => p.id === openId);

  return (
    <div className="page">
      <PageHeader title={t('navProperties')} subtitle={t('adminSubtitle')} Icon={MdApartment} />
      <div className="toolbar">
        <SearchBox
          label={t('searchProperty')}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <Segmented
          label={t('status')}
          value={status}
          onChange={(value) => {
            setPage(1);
            setParams(
              (p) => {
                if (value === 'all') p.delete('status');
                else p.set('status', value);
                return p;
              },
              { replace: true },
            );
          }}
          options={FILTERS.map((value) => ({
            value,
            label: t(value === 'all' ? 'filter_all' : `status_${value}`),
          }))}
        />
      </div>

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.results.length === 0 ? (
        <EmptyState icon={<MdApartment />} text={t('noResults')} />
      ) : (
        <PropertyTable properties={data.results} onOpen={(p) => setOpenId(p.id)} />
      )}
      <Pager page={page} total={data?.total_pages ?? 1} onChange={setPage} />

      {opened && data && (
        <Modal title={opened.name} onClose={() => setOpenId(undefined)}>
          <PropertyPanel property={opened} defaultTerms={data.default_terms} onChanged={reload} />
        </Modal>
      )}
    </div>
  );
}
