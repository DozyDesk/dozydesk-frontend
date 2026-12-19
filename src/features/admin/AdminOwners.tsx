import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdPeople } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Avatar, EmptyState, PageHeader, Pager, SearchBox } from '../../components/ui';
import { shortDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import type { Owner } from './types';

export function AdminOwners() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad<{ results: Owner[]; total_pages: number }>(
    `/management/admin/owners?page_number=${page}&search=${encodeURIComponent(search)}`,
  );
  const open = (owner: Owner) =>
    void navigate(`/properties?search=${encodeURIComponent(owner.phone_number)}`);

  return (
    <div className="page">
      <PageHeader title={t('navOwners')} Icon={MdPeople} />
      <div className="toolbar">
        <SearchBox
          label={t('searchOwner')}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.results.length === 0 ? (
        <EmptyState icon={<MdPeople />} text={t('noOwners')} />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('col_owner')}</th>
                <th>{t('phone')}</th>
                <th className="num">{t('col_properties')}</th>
                <th className="num">{t('status_active')}</th>
                <th className="num">{t('status_waiting')}</th>
                <th>{t('col_joined')}</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((o) => (
                <tr key={o.id} className="clickable" onClick={() => open(o)}>
                  <td>
                    <button type="button" className="cell-link who" onClick={() => open(o)}>
                      <Avatar name={o.full_name} />
                      <span>
                        {o.full_name}
                        {o.email && <span className="note block">{o.email}</span>}
                      </span>
                    </button>
                  </td>
                  <td>+91 {o.phone_number}</td>
                  <td className="num">{o.properties}</td>
                  <td className="num">{o.active}</td>
                  <td className="num">
                    {o.waiting ? <span className="badge waiting">{o.waiting}</span> : 0}
                  </td>
                  <td>{shortDate(o.joined)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={data?.total_pages ?? 1} onChange={setPage} />
    </div>
  );
}
