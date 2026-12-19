import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdChat, MdCheck, MdChevronRight, MdReceiptLong } from 'react-icons/md';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { Avatar, EmptyState, Pager } from '../../components/ui';
import { useConfirm } from '../../components/useConfirm';
import { api } from '../../lib/api';
import { rupees, shortDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import { PaymentPanel } from './PaymentPanel';
import type { Payment, Tab } from './types';

export function PaymentList({ propertyId, tab }: { propertyId: number; tab: Tab }) {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number>();
  const [busy, setBusy] = useState<number>();
  const [failed, setFailed] = useState(false);
  const { ask, confirmBox } = useConfirm();
  const { data, error, reload } = useLoad<{ results: Payment[]; total_pages: number }>(
    `/management/payments/approvals/upi?status=${tab}&payment_mode=all&property_id=${propertyId}&page_number=${page}&page_size=20`,
  );
  const opened = data?.results.find((p) => p.id === openId);

  const month = (iso: string) =>
    new Date(iso).toLocaleDateString(`${i18n.language}-IN`, { month: 'long', year: 'numeric' });

  async function act(payment: Payment, action: 'approve' | 'decline', reason = '') {
    const values = {
      name: payment.tenant_name,
      amount: rupees.format(Number(payment.payment_amount)),
    };
    if (action === 'approve' && !(await ask(t('confirmApprove', values)))) return;
    setBusy(payment.id);
    setFailed(false);
    try {
      await api.post(`/management/payments/${payment.id}/upi/action`, { action, reason });
      setOpenId(undefined);
      reload();
    } catch {
      setFailed(true);
    } finally {
      setBusy(undefined);
    }
  }

  /** Opens WhatsApp with the message written; the owner presses send. */
  const reminder = (p: Payment) => {
    const text = t('reminderText', {
      name: p.tenant_name,
      amount: rupees.format(Number(p.payment_amount)),
      month: month(p.month),
    });
    return `https://wa.me/91${p.tenant_phone}?text=${encodeURIComponent(text)}`;
  };

  if (!data) return <LoadState error={error} onRetry={reload} />;

  return (
    <>
      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}
      {data.results.length === 0 ? (
        <EmptyState icon={<MdReceiptLong />} text={t(`none_${tab}`)} />
      ) : (
        <div className="card list payments-list">
          <div className="list-head" aria-hidden>
            <span>{t('col_tenant')}</span>
            <span>{t('amount')}</span>
            <span />
          </div>
          <ul>
            {data.results.map((p) => (
              <li key={p.id} className="row">
                <button type="button" className="row-link" onClick={() => setOpenId(p.id)}>
                  <Avatar name={p.tenant_name} />
                  <span className="row-title">
                    <strong>{p.tenant_name}</strong>
                    <span className="note">
                      {month(p.month)}
                      {p.room_name ? ` · ${t('roomTitle', { name: p.room_name })}` : ''}
                    </span>
                  </span>
                </button>
                <span className="cell num amount">{rupees.format(Number(p.payment_amount))}</span>
                <span className="cell row-actions">
                  {tab === 'pending' && (
                    <button
                      type="button"
                      className="button success small"
                      disabled={busy === p.id}
                      onClick={() => void act(p, 'approve')}
                    >
                      <MdCheck aria-hidden /> {t('approve')}
                    </button>
                  )}
                  {tab === 'todo' && (
                    <a
                      className="button secondary small"
                      href={reminder(p)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MdChat aria-hidden /> {t('remind')}
                    </a>
                  )}
                  {tab === 'completed' && (
                    <span className="badge green">
                      {t(p.payment_mode === 'cash' ? 'paidCash' : 'paidUpi')}
                      {p.approved_at ? ` · ${shortDate(p.approved_at)}` : ''}
                    </span>
                  )}
                </span>
                <MdChevronRight aria-hidden className="chev" />
              </li>
            ))}
          </ul>
        </div>
      )}
      <Pager page={page} total={data.total_pages} onChange={setPage} />
      {opened && (
        <Modal title={t('paymentDetails')} onClose={() => setOpenId(undefined)}>
          <PaymentPanel
            payment={opened}
            tab={tab}
            busy={busy === opened.id}
            month={month(opened.month)}
            reminder={reminder(opened)}
            onApprove={() => void act(opened, 'approve')}
            onReject={(reason) => void act(opened, 'decline', reason)}
          />
        </Modal>
      )}
      {confirmBox}
    </>
  );
}
