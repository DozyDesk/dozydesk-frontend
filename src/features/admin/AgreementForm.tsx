import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agreement } from '../../lib/agreement';
import { api } from '../../lib/api';
import { rupees, shortDate } from '../../lib/format';

interface Props {
  propertyId: number;
  agreement: Agreement | null;
  defaultTerms: string;
  onSaved: () => void;
}

/** Shows the current charge and lets the super admin set or change it. */
export function AgreementForm({ propertyId, agreement, defaultTerms, onSaved }: Props) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [rate, setRate] = useState('');
  const [terms, setTerms] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  function open() {
    setRate(agreement ? String(agreement.rate_per_bed) : '');
    setTerms(agreement?.terms ?? defaultTerms);
    setFailed(false);
    setEditing(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      await api.post(`/management/admin/properties/${propertyId}/agreement`, {
        rate_per_bed: rate,
        terms: terms.trim(),
      });
      setEditing(false);
      onSaved();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <div className="stack">
        {agreement ? (
          <p>
            {t('chargeSummary', {
              rate: rupees.format(agreement.rate_per_bed),
              beds: agreement.beds,
              total: rupees.format(agreement.monthly_charge),
            })}
            <br />
            {agreement.accepted_at
              ? t('acceptedOn', { date: shortDate(agreement.accepted_at) })
              : t('notAcceptedYet')}
          </p>
        ) : (
          <p>{t('noCharge')}</p>
        )}
        <button type="button" className="link" onClick={open}>
          {t(agreement ? 'changeCharge' : 'setCharge')}
        </button>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={(e) => void save(e)}>
      <label>
        {t('ratePerBed')}
        <input
          type="number"
          min="0"
          step="0.01"
          required
          autoFocus
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
      </label>
      <label>
        {t('terms')}
        <textarea
          required
          rows={8}
          maxLength={10000}
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
        />
      </label>
      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? t('pleaseWait') : t('save')}
      </button>
      <button type="button" className="link" disabled={busy} onClick={() => setEditing(false)}>
        {t('cancel')}
      </button>
    </form>
  );
}
