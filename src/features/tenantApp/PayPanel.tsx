import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MdAccountBalance, MdCheckCircle, MdInfo, MdQrCode2, MdUpload } from 'react-icons/md';
import { LoadState } from '../../components/LoadState';
import { CopyButton } from '../../components/CopyButton';
import { SectionHead } from '../../components/ui';
import { api } from '../../lib/api';
import { rupees } from '../../lib/format';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import type { Rent } from './types';

interface Bank {
  id: number;
  account_holder_name: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  upi_id: string | null;
  is_primary: boolean;
}

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'application/pdf'];

/** How to pay this month's rent, then send the payment photo for the owner to approve. */
export function PayPanel({
  rent,
  propertyId,
  onSent,
}: {
  rent: Rent;
  propertyId: number;
  onSent: () => void;
}) {
  const { t } = useTranslation();
  const tenantId = useSession((s) => s.user?.id);
  const banks = useLoad<Bank[]>(`/management/get/properties/${propertyId}/bank-details`);
  const [file, setFile] = useState<File>();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const bank = banks.data?.find((b) => b.is_primary) ?? banks.data?.[0];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) return setProblem('chooseProof');
    if (!TYPES.includes(file.type)) return setProblem('badProofType');
    if (file.size > MAX_BYTES) return setProblem('proofTooBig');
    setProblem(null);
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('type', 'payment_doc');
      form.append('tenant_id', String(tenantId));
      const { file_url } = await api.upload<{ file_url: string }>('/core/upload', form);
      await api.patch(`/management/payments/${rent.id}/pay`, {
        payment_mode: 'upi',
        payment_screenshot: file_url,
      });
      setSent(true);
      onSent();
    } catch {
      setProblem('proofNotSent');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="done-state">
        <span className="icon-tile green large" aria-hidden>
          <MdCheckCircle />
        </span>
        <h3>{t('paymentSent')}</h3>
        <p className="meta">{t('paymentSentHint')}</p>
      </div>
    );
  }

  return (
    <>
      <strong className="panel-amount">{rupees.format(Number(rent.payment_amount))}</strong>
      {rent.status === 'declined' && rent.decline_reason && (
        <p className="error">{t('rejectedWith', { reason: rent.decline_reason })}</p>
      )}

      <section className="panel-section">
        <SectionHead title={t('payTo')} Icon={MdAccountBalance} />
        {!banks.data ? (
          <LoadState error={banks.error} onRetry={banks.reload} />
        ) : !bank ? (
          <p className="meta">{t('noBankForTenant')}</p>
        ) : (
          <dl className="bank-lines">
            {bank.upi_id && (
              <div>
                <dt className="with-icon">
                  <MdQrCode2 aria-hidden /> {t('upiId')}
                </dt>
                <dd className="mono">
                  {bank.upi_id}
                  <CopyButton text={bank.upi_id} />
                </dd>
              </div>
            )}
            <div>
              <dt>{t('accountHolder')}</dt>
              <dd>{bank.account_holder_name}</dd>
            </div>
            <div>
              <dt>{t('accountNumber')}</dt>
              <dd className="mono">
                {bank.account_number}
                <CopyButton text={bank.account_number} />
              </dd>
            </div>
            <div>
              <dt>{t('ifsc')}</dt>
              <dd className="mono">
                {bank.ifsc_code} · {bank.bank_name}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <form className="panel-section form" onSubmit={(e) => void submit(e)} noValidate>
        <SectionHead title={t('sendProof')} Icon={MdUpload} />
        <label className="file-drop">
          <MdUpload aria-hidden />
          <span>{file ? file.name : t('chooseProofFile')}</span>
          <small className="meta">{t('proofTypes')}</small>
          <input
            type="file"
            accept="image/png,image/jpeg,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0])}
          />
        </label>
        {problem && (
          <p className="error" role="alert">
            {t(problem)}
          </p>
        )}
        <button className="button success" disabled={busy}>
          {busy ? t('pleaseWait') : t('sendForApproval')}
        </button>
        <p className="meta with-icon">
          <MdInfo aria-hidden /> {t('cashNote')}
        </p>
      </form>
    </>
  );
}
