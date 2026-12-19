import { useTranslation } from 'react-i18next';
import {
  MdBadge,
  MdBed,
  MdCall,
  MdChat,
  MdCurrencyRupee,
  MdEmail,
  MdEvent,
  MdEventBusy,
  MdLogout,
  MdPhone,
  MdSavings,
  MdUndo,
} from 'react-icons/md';
import { Avatar, Details, type DetailRow } from '../../components/ui';
import { rupees, shortDate } from '../../lib/format';
import type { NoticeAction, Tenant } from './types';

export function TenantPanel({
  tenant,
  onNotice,
}: {
  tenant: Tenant;
  onNotice: (action: NoticeAction) => void;
}) {
  const { t } = useTranslation();
  const bed = tenant.bed_name.replace('Bed-', '');
  return (
    <>
      <div className="who">
        <Avatar name={tenant.name} large />
        <div>
          <strong>{tenant.name}</strong>
          <StatusBadge tenant={tenant} />
        </div>
      </div>
      <div className="panel-actions">
        <a className="button secondary" href={`tel:+91${tenant.phone_number}`}>
          <MdCall aria-hidden /> {t('call')}
        </a>
        <a
          className="button secondary"
          href={`https://wa.me/91${tenant.phone_number}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MdChat aria-hidden /> {t('whatsapp')}
        </a>
      </div>
      <Details
        rows={[
          [t('phone'), `+91 ${tenant.phone_number}`, MdPhone],
          ...(tenant.email ? [[t('email'), tenant.email, MdEmail] satisfies DetailRow] : []),
          [
            t('room'),
            tenant.room_name ? t('stays', { room: tenant.room_name, bed }) : t('noRoom'),
            MdBed,
          ],
          [t('rent'), rupees.format(tenant.rent_amount), MdCurrencyRupee],
          [t('deposit'), rupees.format(tenant.deposite_amount), MdSavings],
          [
            t('notice'),
            tenant.is_on_notice
              ? tenant.move_out_date
                ? t('leavingOn', { date: shortDate(tenant.move_out_date) })
                : t('leavingSoon')
              : t('notOnNotice'),
            MdEvent,
          ],
          [t('documents'), t(tenant.isDocVerified ? 'docsUploaded' : 'docsMissing'), MdBadge],
        ]}
      />
      <div className="panel-actions">
        {tenant.is_on_notice ? (
          <button type="button" className="button secondary" onClick={() => onNotice('cancel')}>
            <MdUndo aria-hidden /> {t('cancelNotice')}
          </button>
        ) : (
          <button type="button" className="button secondary" onClick={() => onNotice('start')}>
            <MdEventBusy aria-hidden /> {t('startNotice')}
          </button>
        )}
        <button type="button" className="button danger" onClick={() => onNotice('complete')}>
          <MdLogout aria-hidden /> {t('movedOut')}
        </button>
      </div>
    </>
  );
}

export function StatusBadge({ tenant }: { tenant: Tenant }) {
  const { t } = useTranslation();
  if (!tenant.is_on_notice) return <span className="badge green">{t('statusStaying')}</span>;
  return (
    <span className="badge amber">
      {tenant.move_out_date
        ? t('leavingOn', { date: shortDate(tenant.move_out_date) })
        : t('leavingSoon')}
    </span>
  );
}
