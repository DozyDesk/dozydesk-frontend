import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdCall,
  MdCheckCircle,
  MdDescription,
  MdEvent,
  MdGroups,
  MdMeetingRoom,
  MdPerson,
  MdPhone,
  MdPlace,
  MdPowerSettingsNew,
} from 'react-icons/md';
import { Details, SectionHead } from '../../components/ui';
import { useConfirm } from '../../components/useConfirm';
import { api } from '../../lib/api';
import { shortDate } from '../../lib/format';
import { AgreementForm } from './AgreementForm';
import { AgreementBadge } from './PropertyTable';
import type { AdminProperty } from './types';

/** Everything about one property, with the agreement and the on/off switch. */
export function PropertyPanel({
  property: p,
  defaultTerms,
  onChanged,
}: {
  property: AdminProperty;
  defaultTerms: string;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const { ask, confirmBox } = useConfirm();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = p.status === 'active';
  // The backend refuses activation too; this only explains it earlier.
  const blocked = !active && !p.agreement?.accepted_at;

  async function setActive(next: boolean) {
    const question = t(next ? 'confirmActivate' : 'confirmDeactivate', {
      name: p.name,
      owner: p.owner_name,
    });
    if (!(await ask(question))) return;
    setBusy(true);
    setFailed(false);
    try {
      await api.post(`/management/admin/properties/${p.id}/status`, { active: next });
      onChanged();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Details
        rows={[
          [t('col_owner'), p.owner_name, MdPerson],
          [t('phone'), p.owner_phone ? `+91 ${p.owner_phone}` : '—', MdPhone],
          [
            t('address'),
            [p.address, p.city, p.state, p.pincode].filter(Boolean).join(', '),
            MdPlace,
          ],
          [t('propertyType'), p.property_type ? t(`type_${p.property_type}`) : '—', MdGroups],
          [
            t('size'),
            t('propertySize', { city: p.city, rooms: p.rooms, beds: p.beds }),
            MdMeetingRoom,
          ],
          [t('addedOn'), shortDate(p.created_at), MdEvent],
        ]}
      />
      {p.owner_phone && (
        <a className="button secondary" href={`tel:+91${p.owner_phone}`}>
          <MdCall aria-hidden /> {t('call')}
        </a>
      )}

      <section className="panel-section">
        <SectionHead
          title={t('agreement')}
          Icon={MdDescription}
          action={<AgreementBadge property={p} />}
        />
        <AgreementForm
          propertyId={p.id}
          agreement={p.agreement}
          defaultTerms={defaultTerms}
          onSaved={onChanged}
        />
      </section>

      <section className="panel-section">
        <SectionHead
          title={t('activation')}
          Icon={MdPowerSettingsNew}
          tone={active ? 'green' : 'amber'}
          action={<span className={`badge ${p.status}`}>{t(`status_${p.status}`)}</span>}
        />
        {blocked && <p className="note">{t('needsAcceptance')}</p>}
        {failed && (
          <p className="error" role="alert">
            {t('errorGeneric')}
          </p>
        )}
        <button
          type="button"
          className={active ? 'button danger' : 'button success'}
          disabled={busy || blocked}
          onClick={() => void setActive(!active)}
        >
          {active ? <MdPowerSettingsNew aria-hidden /> : <MdCheckCircle aria-hidden />}
          {t(active ? 'deactivate' : 'activate')}
        </button>
      </section>
      {confirmBox}
    </>
  );
}
