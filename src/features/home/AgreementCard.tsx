import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadState } from '../../components/LoadState';
import type { Agreement } from '../../lib/agreement';
import { api, ApiError } from '../../lib/api';
import { rupees, shortDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import type { Property } from '../../lib/ownerContext';

/** The owner's charge and terms: asks for acceptance, then keeps them readable. */
export function AgreementCard({ property }: { property: Property }) {
  const { t } = useTranslation();
  const path = `/management/properties/${property.id}/agreement`;
  const { data, error, reload } = useLoad<{ agreement: Agreement | null }>(path);
  const [read, setRead] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  if (!data) return <LoadState error={error} onRetry={reload} />;
  const agreement = data.agreement;
  if (!agreement) {
    return property.is_active ? null : <p className="card">{t('propertyInactive')}</p>;
  }

  async function accept(id: number) {
    setBusy(true);
    setProblem(undefined);
    try {
      await api.post(`${path}/accept`, { agreement_id: id });
      reload();
    } catch (e) {
      const changed = e instanceof ApiError && e.status === 409;
      setProblem(changed ? 'agreementChanged' : 'errorGeneric');
      if (changed) {
        setRead(false);
        reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const details = (
    <>
      <dl className="totals">
        <dt>{t('ratePerBed')}</dt>
        <dd>{rupees.format(agreement.rate_per_bed)}</dd>
        <dt>{t('beds')}</dt>
        <dd>{agreement.beds}</dd>
        <dt>{t('monthlyCharge')}</dt>
        <dd>{rupees.format(agreement.monthly_charge)}</dd>
      </dl>
      <p className="terms">{agreement.terms}</p>
    </>
  );

  if (agreement.accepted_at) {
    return (
      <>
        {!property.is_active && <p className="card">{t('acceptedWaiting')}</p>}
        <details className="card">
          <summary>{t('yourAgreement', { date: shortDate(agreement.accepted_at) })}</summary>
          {details}
        </details>
      </>
    );
  }

  return (
    <section className="card stack">
      <h2>{t('agreementTitle')}</h2>
      {details}
      <label className="check">
        <input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} />
        {t('iAgree')}
      </label>
      {problem && (
        <p className="error" role="alert">
          {t(problem)}
        </p>
      )}
      <button
        type="button"
        className="button"
        disabled={!read || busy}
        onClick={() => void accept(agreement.id)}
      >
        {busy ? t('pleaseWait') : t('accept')}
      </button>
    </section>
  );
}
