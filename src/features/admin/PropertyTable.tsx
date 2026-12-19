import { useTranslation } from 'react-i18next';
import { rupees } from '../../lib/format';
import type { AdminProperty } from './types';

export function AgreementBadge({ property }: { property: AdminProperty }) {
  const { t } = useTranslation();
  const a = property.agreement;
  const [tone, key] = !a
    ? ['inactive', 'agreement_none']
    : a.accepted_at
      ? ['active', 'agreement_accepted']
      : ['waiting', 'agreement_pending'];
  return <span className={`badge ${tone}`}>{t(key)}</span>;
}

export function PropertyTable({
  properties,
  onOpen,
}: {
  properties: AdminProperty[];
  onOpen: (property: AdminProperty) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>{t('col_property')}</th>
            <th>{t('col_owner')}</th>
            <th className="num">{t('beds')}</th>
            <th className="num">{t('col_charge')}</th>
            <th>{t('agreement')}</th>
            <th>{t('status')}</th>
          </tr>
        </thead>
        <tbody>
          {properties.map((p) => (
            <tr key={p.id} className="clickable" onClick={() => onOpen(p)}>
              <td>
                <button type="button" className="cell-link" onClick={() => onOpen(p)}>
                  {p.name}
                </button>
                <div className="note">{p.city}</div>
              </td>
              <td>
                {p.owner_name}
                <div className="note">{p.owner_phone}</div>
              </td>
              <td className="num">{p.beds}</td>
              <td className="num">
                {p.agreement ? rupees.format(p.agreement.monthly_charge) : '—'}
              </td>
              <td>
                <AgreementBadge property={p} />
              </td>
              <td>
                <span className={`badge ${p.status}`}>{t(`status_${p.status}`)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
