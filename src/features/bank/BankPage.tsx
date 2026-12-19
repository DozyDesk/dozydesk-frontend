import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MdAccountBalance, MdAdd, MdDelete, MdEdit, MdQrCode2, MdStar } from 'react-icons/md';
import { CopyButton } from '../../components/CopyButton';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { EmptyState, PageHeader } from '../../components/ui';
import { useConfirm } from '../../components/useConfirm';
import { api } from '../../lib/api';
import { useOwnerContext } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';

interface BankDetail {
  id: number;
  account_holder_name: string;
  bank_name: string;
  branch_name: string | null;
  account_number: string;
  ifsc_code: string;
  upi_id: string | null;
  is_primary: boolean;
}

/** Shows only the last four digits until the person asks to see more. */
const masked = (number: string) => `•••• ${number.slice(-4)}`;

export function BankPage() {
  const { t } = useTranslation();
  const { property } = useOwnerContext();
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdAccountBalance />} text={t('afterActivation')} />;
  }
  return <Bank key={property.id} propertyId={property.id} />;
}

function Bank({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const { can } = useOwnerContext();
  const [editing, setEditing] = useState<BankDetail | 'new'>();
  const [failed, setFailed] = useState(false);
  const { ask, confirmBox } = useConfirm();
  const { data, error, reload } = useLoad<BankDetail[]>(
    `/management/get/properties/${propertyId}/bank-details`,
  );

  async function remove(bank: BankDetail) {
    if (
      !(await ask(
        t('confirmDeleteBank', { bank: bank.bank_name, number: masked(bank.account_number) }),
      ))
    )
      return;
    setFailed(false);
    try {
      await api.delete(`/management/delete/bank-details/${bank.id}`);
      reload();
    } catch {
      setFailed(true);
    }
  }

  // Primary first, so tenants and the owner see the main account at the top.
  const list = [...(data ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));

  return (
    <div className="page">
      <PageHeader title={t('bankDetails')} subtitle={t('bankHint')} Icon={MdAccountBalance}>
        {can.manageBank && (
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <MdAdd aria-hidden /> {t('addBank')}
          </button>
        )}
      </PageHeader>

      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState icon={<MdAccountBalance />} text={t('noBank')}>
          {can.manageBank && (
            <button type="button" className="button" onClick={() => setEditing('new')}>
              <MdAdd aria-hidden /> {t('addBank')}
            </button>
          )}
        </EmptyState>
      ) : (
        <ul className="grid">
          {list.map((b) => (
            <li key={b.id}>
              <BankCard
                bank={b}
                canManage={can.manageBank}
                onEdit={() => setEditing(b)}
                onDelete={() => void remove(b)}
              />
            </li>
          ))}
        </ul>
      )}

      {editing && can.manageBank && (
        <Modal
          title={t(editing === 'new' ? 'addBank' : 'editBank')}
          onClose={() => setEditing(undefined)}
        >
          <BankForm
            propertyId={propertyId}
            bank={editing === 'new' ? undefined : editing}
            first={list.length === 0}
            onDone={() => {
              setEditing(undefined);
              reload();
            }}
            onCancel={() => setEditing(undefined)}
          />
        </Modal>
      )}
      {confirmBox}
    </div>
  );
}

function BankCard({
  bank: b,
  canManage,
  onEdit,
  onDelete,
}: {
  bank: BankDetail;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  return (
    <article className="card bank-card">
      <div className="section-head">
        <span className="icon-tile brand" aria-hidden>
          <MdAccountBalance />
        </span>
        <div className="grow">
          <h2>{b.bank_name}</h2>
          <span className="meta">{b.branch_name || '—'}</span>
        </div>
        {b.is_primary && (
          <span className="badge green">
            <MdStar aria-hidden /> {t('primary')}
          </span>
        )}
      </div>
      <dl className="bank-lines">
        <div>
          <dt>{t('accountHolder')}</dt>
          <dd>{b.account_holder_name}</dd>
        </div>
        <div>
          <dt>{t('accountNumber')}</dt>
          <dd className="mono">
            {shown ? b.account_number : masked(b.account_number)}
            <button type="button" className="link" onClick={() => setShown(!shown)}>
              {t(shown ? 'hide' : 'show')}
            </button>
          </dd>
        </div>
        <div>
          <dt>{t('ifsc')}</dt>
          <dd className="mono">{b.ifsc_code}</dd>
        </div>
        {b.upi_id && (
          <div>
            <dt className="with-icon">
              <MdQrCode2 aria-hidden /> {t('upiId')}
            </dt>
            <dd className="mono">
              {b.upi_id}
              <CopyButton text={b.upi_id} />
            </dd>
          </div>
        )}
      </dl>
      {canManage && (
        <div className="card-foot">
          <button type="button" className="link" onClick={onEdit}>
            <MdEdit aria-hidden /> {t('edit')}
          </button>
          <button type="button" className="link danger-link" onClick={onDelete}>
            <MdDelete aria-hidden /> {t('delete')}
          </button>
        </div>
      )}
    </article>
  );
}

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI = /^[\w.-]{2,}@[a-zA-Z]{2,}$/;

function BankForm({
  propertyId,
  bank,
  first,
  onDone,
  onCancel,
}: {
  propertyId: number;
  bank?: BankDetail;
  first: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [v, setV] = useState({
    account_holder_name: bank?.account_holder_name ?? '',
    bank_name: bank?.bank_name ?? '',
    branch_name: bank?.branch_name ?? '',
    account_number: bank?.account_number ?? '',
    ifsc_code: bank?.ifsc_code ?? '',
    upi_id: bank?.upi_id ?? '',
    is_primary: bank?.is_primary ?? first,
  });
  const [confirmNumber, setConfirmNumber] = useState(bank?.account_number ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof v, value: string | boolean) =>
    setV((old) => ({ ...old, [key]: value }));

  function firstProblem() {
    if (!/^[\p{L} .]{3,}$/u.test(v.account_holder_name.trim())) return 'badHolder';
    if (v.bank_name.trim().length < 2) return 'badBankName';
    if (!/^\d{9,18}$/.test(v.account_number)) return 'badAccount';
    if (v.account_number !== confirmNumber) return 'accountMismatch';
    if (!IFSC.test(v.ifsc_code)) return 'badIfsc';
    if (v.upi_id && !UPI.test(v.upi_id)) return 'badUpi';
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = firstProblem();
    setProblem(found);
    if (found) return;
    setBusy(true);
    const body = {
      ...v,
      account_holder_name: v.account_holder_name.trim(),
      bank_name: v.bank_name.trim(),
      branch_name: v.branch_name.trim(),
      upi_id: v.upi_id.trim() || null,
      property: propertyId,
    };
    try {
      if (bank) await api.put(`/management/update/bank-details/${bank.id}`, body);
      else await api.post('/management/add/bank-details', body);
      onDone();
    } catch {
      setProblem('bankNotSaved');
      setBusy(false);
    }
  }

  const text = (key: 'account_holder_name' | 'bank_name' | 'branch_name', label: string) => (
    <label>
      {t(label)}
      <input value={v[key]} maxLength={255} onChange={(e) => set(key, e.target.value)} />
    </label>
  );

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      {text('account_holder_name', 'accountHolder')}
      <div className="pair">
        {text('bank_name', 'bankName')}
        {text('branch_name', 'branchOptional')}
      </div>
      <label>
        {t('accountNumber')}
        <input
          inputMode="numeric"
          autoComplete="off"
          value={v.account_number}
          onChange={(e) => set('account_number', e.target.value.replace(/\D/g, '').slice(0, 18))}
        />
      </label>
      <label>
        {t('accountNumberAgain')}
        <input
          inputMode="numeric"
          autoComplete="off"
          value={confirmNumber}
          onPaste={(e) => e.preventDefault()}
          onChange={(e) => setConfirmNumber(e.target.value.replace(/\D/g, '').slice(0, 18))}
        />
      </label>
      <div className="pair">
        <label>
          {t('ifsc')}
          <input
            value={v.ifsc_code}
            autoComplete="off"
            placeholder="SBIN0001234"
            onChange={(e) =>
              set('ifsc_code', e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 11))
            }
          />
        </label>
        <label>
          {t('upiOptional')}
          <input
            value={v.upi_id}
            autoComplete="off"
            placeholder="name@bank"
            onChange={(e) => set('upi_id', e.target.value.trim())}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={v.is_primary}
          onChange={(e) => set('is_primary', e.target.checked)}
        />
        {t('makePrimary')}
      </label>
      {problem && (
        <p className="error" role="alert">
          {t(problem)}
        </p>
      )}
      <div className="panel-actions">
        <button className="button" disabled={busy}>
          {busy ? t('pleaseWait') : t('save')}
        </button>
        <button type="button" className="button secondary" disabled={busy} onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
