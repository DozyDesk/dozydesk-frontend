import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdCall,
  MdChat,
  MdChevronRight,
  MdEmail,
  MdInfo,
  MdManageAccounts,
  MdPersonAdd,
  MdPhone,
} from 'react-icons/md';
import { Navigate } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { Avatar, Details, EmptyState, PageHeader, type DetailRow } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { useOwnerContext } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';

interface Manager {
  id: number;
  name: string;
  phone_number: string;
  email: string | null;
}

export function ManagersPage() {
  const { t } = useTranslation();
  const { property, can } = useOwnerContext();
  if (!can.manageManagers) return <Navigate to="/" replace />;
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdManageAccounts />} text={t('managersAfterActivation')} />;
  }
  return <Managers key={property.id} propertyId={property.id} />;
}

function Managers({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<number>();
  const { data, error, reload } = useLoad<{ results: Manager[] }>(
    '/management/properties/users?page_number=1&page_size=50',
    { property_id: propertyId, role: 'manager', search: '' },
  );
  const opened = data?.results.find((m) => m.id === openId);

  return (
    <div className="page">
      <PageHeader title={t('managers')} subtitle={t('managersHint')} Icon={MdManageAccounts}>
        <button type="button" className="button" onClick={() => setAdding(true)}>
          <MdPersonAdd aria-hidden /> {t('addManager')}
        </button>
      </PageHeader>

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.results.length === 0 ? (
        <EmptyState icon={<MdManageAccounts />} text={t('noManagers')}>
          <button type="button" className="button" onClick={() => setAdding(true)}>
            <MdPersonAdd aria-hidden /> {t('addManager')}
          </button>
        </EmptyState>
      ) : (
        <div className="card list managers-list">
          <div className="list-head" aria-hidden>
            <span>{t('col_manager')}</span>
            <span>{t('phone')}</span>
            <span>{t('email')}</span>
          </div>
          <ul>
            {data.results.map((m) => (
              <li key={m.id} className="row">
                <button type="button" className="row-link" onClick={() => setOpenId(m.id)}>
                  <Avatar name={m.name} />
                  <span className="row-title">
                    <strong>{m.name}</strong>
                  </span>
                </button>
                <span className="cell">+91 {m.phone_number}</span>
                <span className="cell meta">{m.email || '—'}</span>
                <MdChevronRight aria-hidden className="chev" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {opened && (
        <Modal title={t('col_manager')} onClose={() => setOpenId(undefined)}>
          <div className="who">
            <Avatar name={opened.name} large />
            <div>
              <strong>{opened.name}</strong>
              <span className="badge brand">{t('role_manager')}</span>
            </div>
          </div>
          <div className="panel-actions">
            <a className="button secondary" href={`tel:+91${opened.phone_number}`}>
              <MdCall aria-hidden /> {t('call')}
            </a>
            <a
              className="button secondary"
              href={`https://wa.me/91${opened.phone_number}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MdChat aria-hidden /> {t('whatsapp')}
            </a>
          </div>
          <Details
            rows={[
              [t('phone'), `+91 ${opened.phone_number}`, MdPhone],
              ...(opened.email ? [[t('email'), opened.email, MdEmail] satisfies DetailRow] : []),
            ]}
          />
          <p className="meta with-icon">
            <MdInfo aria-hidden /> {t('managerCan')}
          </p>
        </Modal>
      )}

      {adding && (
        <Modal title={t('addManager')} onClose={() => setAdding(false)}>
          <AddManagerForm
            propertyId={propertyId}
            onDone={() => {
              setAdding(false);
              reload();
            }}
            onCancel={() => setAdding(false)}
          />
        </Modal>
      )}
    </div>
  );
}

function AddManagerForm({
  propertyId,
  onDone,
  onCancel,
}: {
  propertyId: number;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found =
      name.trim().length < 3
        ? 'badTenantName'
        : !/^[6-9]\d{9}$/.test(phone)
          ? 'phoneInvalid'
          : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
            ? 'badEmail'
            : null;
    setProblem(found);
    if (found) return;
    setBusy(true);
    try {
      await api.post('/management/add/property/user', {
        role: 'manager',
        property_id: propertyId,
        name: name.trim(),
        phone_number: phone,
        country_code: '+91',
        ...(email && { email: email.trim() }),
        ...(gender && { gender }),
      });
      onDone();
    } catch (e) {
      const unsure = e instanceof ApiError && (e.status === 500 || e.status === 0);
      setProblem(unsure ? 'managerMaybeSaved' : 'managerNotSaved');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      <label>
        {t('tenantName')}
        <input value={name} maxLength={100} autoFocus onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        {t('tenantPhone')}
        <input
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
        />
      </label>
      <label>
        {t('emailOptional')}
        <input
          type="email"
          value={email}
          maxLength={150}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <div className="choice" role="group">
        {['male', 'female'].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={gender === value}
            onClick={() => setGender(value)}
          >
            {t(value)}
          </button>
        ))}
      </div>
      <p className="meta with-icon">
        <MdInfo aria-hidden /> {t('managerLoginNote')}
      </p>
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
