import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdReceiptLong } from 'react-icons/md';
import { LoadState } from '../../components/LoadState';
import { EmptyState, PageHeader, Pager } from '../../components/ui';
import { rupees, shortDate } from '../../lib/format';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import { STATUS_TONE, type Rent } from './types';

export function TenantPayments() {
  const { t, i18n } = useTranslation();
  const userId = useSession((s) => s.user?.id ?? 0);
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad<{ results: Rent[]; total_pages: number }>(
    `/management/payments/tenant/${userId}/history?page_number=${page}&page_size=12`,
  );
  const month = (iso: string) =>
    new Date(iso).toLocaleDateString(`${i18n.language}-IN`, { month: 'long', year: 'numeric' });

  return (
    <div className="page">
      <PageHeader title={t('navPayments')} subtitle={t('paymentsHint')} Icon={MdReceiptLong} />
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.results.length === 0 ? (
        <EmptyState icon={<MdReceiptLong />} text={t('noPaymentsYet')} />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('month')}</th>
                <th className="num">{t('amount')}</th>
                <th>{t('paidBy')}</th>
                <th>{t('status')}</th>
                <th>{t('approvedBy')}</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{month(r.month)}</strong>
                  </td>
                  <td className="num">{rupees.format(Number(r.payment_amount))}</td>
                  <td>{r.payment_mode ? t(`mode_${r.payment_mode}`) : '—'}</td>
                  <td>
                    <span className={`badge ${STATUS_TONE[r.status]}`}>
                      {t(`rent_${r.status}`)}
                    </span>
                    {r.decline_reason && <div className="meta">{r.decline_reason}</div>}
                  </td>
                  <td>
                    {r.approved_at
                      ? `${r.approved_by_name ?? ''} · ${shortDate(r.approved_at)}`
                      : '—'}
                  </td>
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
