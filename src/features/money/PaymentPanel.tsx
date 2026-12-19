import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdBed,
  MdCalendarMonth,
  MdCall,
  MdChat,
  MdCheck,
  MdClose,
  MdImage,
  MdInfo,
  MdPayments,
  MdSchedule,
  MdVerified,
} from 'react-icons/md';
import { Avatar, Details, type DetailRow } from '../../components/ui';
import { rupees, shortDate } from '../../lib/format';
import type { Payment, Tab } from './types';

interface Props {
  payment: Payment;
  tab: Tab;
  busy: boolean;
  month: string;
  reminder: string;
  onApprove: () => void;
  onReject: (reason: string) => void;
}

export function PaymentPanel({
  payment: p,
  tab,
  busy,
  month,
  reminder,
  onApprove,
  onReject,
}: Props) {
  const { t } = useTranslation();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  // Only a real web address may become a link.
  const proof = p.payment_screenshot?.startsWith('https://') ? p.payment_screenshot : null;

  return (
    <>
      <div className="who">
        <Avatar name={p.tenant_name} large />
        <div>
          <strong>{p.tenant_name}</strong>
          <span className="note">{month}</span>
        </div>
      </div>
      <strong className="panel-amount">{rupees.format(Number(p.payment_amount))}</strong>
      <Details
        rows={[
          [t('room'), p.room_name ? t('roomTitle', { name: p.room_name }) : t('noRoom'), MdBed],
          [t('month'), month, MdCalendarMonth],
          ...(p.payment_mode
            ? [[t('paidBy'), t(`mode_${p.payment_mode}`), MdPayments] satisfies DetailRow]
            : []),
          ...(p.created_at && tab !== 'todo'
            ? [[t('sentOn'), shortDate(p.created_at), MdSchedule] satisfies DetailRow]
            : []),
          ...(p.approved_at
            ? [
                [
                  t('approvedBy'),
                  `${p.approved_by_name ?? ''} · ${shortDate(p.approved_at)}`,
                  MdVerified,
                ] satisfies DetailRow,
              ]
            : []),
          ...(p.decline_reason
            ? [[t('rejectedBecause'), p.decline_reason, MdInfo] satisfies DetailRow]
            : []),
        ]}
      />

      {tab === 'pending' &&
        (proof ? (
          <a className="button secondary" href={proof} target="_blank" rel="noopener noreferrer">
            <MdImage aria-hidden /> {t('seeProof')}
          </a>
        ) : (
          <p className="note">{t('noProof')}</p>
        ))}

      {tab === 'pending' && !rejecting && (
        <div className="panel-actions">
          <button type="button" className="button success" disabled={busy} onClick={onApprove}>
            <MdCheck aria-hidden /> {t('approve')}
          </button>
          <button type="button" className="button secondary" onClick={() => setRejecting(true)}>
            <MdClose aria-hidden /> {t('reject')}
          </button>
        </div>
      )}

      {rejecting && (
        <div className="form">
          <label>
            {t('declineReason')}
            <input
              value={reason}
              maxLength={200}
              autoFocus
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="panel-actions">
            <button
              type="button"
              className="button danger"
              disabled={!reason.trim() || busy}
              onClick={() => onReject(reason.trim())}
            >
              {t('reject')}
            </button>
            <button type="button" className="button secondary" onClick={() => setRejecting(false)}>
              {t('cancel')}
            </button>
          </div>
        </div>
      )}

      {tab === 'todo' && (
        <div className="panel-actions">
          <a className="button success" href={reminder} target="_blank" rel="noopener noreferrer">
            <MdChat aria-hidden /> {t('remind')}
          </a>
          <a className="button secondary" href={`tel:+91${p.tenant_phone}`}>
            <MdCall aria-hidden /> {t('call')}
          </a>
        </div>
      )}
    </>
  );
}
