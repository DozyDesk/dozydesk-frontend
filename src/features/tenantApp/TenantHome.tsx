import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdApartment,
  MdArrowForward,
  MdBed,
  MdCampaign,
  MdCheckCircle,
  MdCurrencyRupee,
  MdMeetingRoom,
  MdReceiptLong,
  MdRestaurantMenu,
} from 'react-icons/md';
import { Link } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { Details, PageHeader, Section } from '../../components/ui';
import { rupees, shortDate } from '../../lib/format';
import { useOwnerContext } from '../../lib/ownerContext';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import { PayPanel } from './PayPanel';
import { STATUS_TONE, type Rent } from './types';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export function TenantHome() {
  const { t, i18n } = useTranslation();
  const user = useSession((s) => s.user);
  const { property } = useOwnerContext();
  const [paying, setPaying] = useState(false);
  const todo = useLoad<Rent | 0>('/management/payments/me/todo');
  const history = useLoad<{ results: Rent[] }>(
    `/management/payments/tenant/${user?.id ?? 0}/history?page_number=1&page_size=4`,
  );
  if (!property) return null;

  const month = (iso: string) =>
    new Date(iso).toLocaleDateString(`${i18n.language}-IN`, { month: 'long', year: 'numeric' });
  const due = todo.data || undefined;
  const latest = due ?? history.data?.results[0];
  const greeting =
    new Date().getHours() < 12
      ? 'goodMorning'
      : new Date().getHours() < 17
        ? 'goodAfternoon'
        : 'goodEvening';

  return (
    <div className="page">
      <PageHeader
        eyebrow={new Date().toLocaleDateString(`${i18n.language}-IN`, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
        title={t('greetingName', { greeting: t(greeting), name: user?.full_name.split(' ')[0] })}
        subtitle={property.name}
      />

      <div className="columns">
        <div className="stack-col">
          <Section title={t('rentThisMonth')} Icon={MdCurrencyRupee} tone={due ? 'red' : 'green'}>
            {todo.data === undefined ? (
              <LoadState error={todo.error} onRetry={todo.reload} />
            ) : !due ? (
              <div className="done-state left">
                <span className="icon-tile green large" aria-hidden>
                  <MdCheckCircle />
                </span>
                <div>
                  <h3>{t('noRentDue')}</h3>
                  <p className="meta">{t('noRentDueHint')}</p>
                </div>
              </div>
            ) : (
              <div className="rent-due">
                <div>
                  <span className="meta">{month(due.month)}</span>
                  <strong className="kpi-value">{rupees.format(Number(due.payment_amount))}</strong>
                  <span className={`badge ${STATUS_TONE[due.status]}`}>
                    {t(`rent_${due.status}`)}
                  </span>
                </div>
                <button type="button" className="button success" onClick={() => setPaying(true)}>
                  <MdCurrencyRupee aria-hidden /> {t('payRent')}
                </button>
              </div>
            )}
          </Section>

          <Section
            title={t('recentPayments')}
            Icon={MdReceiptLong}
            action={
              <Link className="link" to="/payments">
                {t('seeAll')} <MdArrowForward aria-hidden />
              </Link>
            }
          >
            {!history.data ? (
              <LoadState error={history.error} onRetry={history.reload} />
            ) : history.data.results.length === 0 ? (
              <p className="meta">{t('noPaymentsYet')}</p>
            ) : (
              <ul className="figure-list">
                {history.data.results.map((r) => (
                  <li key={r.id}>
                    <span className={`badge ${STATUS_TONE[r.status]}`}>
                      {t(`rent_${r.status}`)}
                    </span>
                    <span>{month(r.month)}</span>
                    <strong>{rupees.format(Number(r.payment_amount))}</strong>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="stack-col">
          <Section title={t('myStay')} Icon={MdBed}>
            <Details
              rows={[
                [t('property'), property.name, MdApartment],
                [
                  t('room'),
                  latest?.room ? t('roomTitle', { name: latest.room }) : '—',
                  MdMeetingRoom,
                ],
                [t('bed'), latest?.bed_number ? latest.bed_number.replace('Bed-', '') : '—', MdBed],
              ]}
            />
          </Section>
          <TodayFood propertyId={property.id} />
          <LatestNews propertyId={property.id} />
        </div>
      </div>

      {paying && due && (
        <Modal
          title={t('payRentFor', { month: month(due.month) })}
          onClose={() => setPaying(false)}
        >
          <PayPanel
            rent={due}
            propertyId={property.id}
            onSent={() => {
              todo.reload();
              history.reload();
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function TodayFood({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const day = DAYS[(new Date().getDay() + 6) % 7] ?? 'monday';
  const { data: all } = useLoad<
    { id: number; food_name: string; food_type: string; meal_type: string; weekday: string }[]
  >(`/management/get/food-menu/${propertyId}?weekday=${day}`);
  const data = all?.filter((i) => i.weekday === day);
  return (
    <Section
      title={t('todaysFood')}
      Icon={MdRestaurantMenu}
      tone="amber"
      action={
        <Link className="link" to="/food">
          {t('seeAll')} <MdArrowForward aria-hidden />
        </Link>
      }
    >
      {!data || data.length === 0 ? (
        <p className="meta">{t('noFood')}</p>
      ) : (
        <ul className="today-food">
          {['breakfast', 'lunch', 'snacks', 'dinner'].map((meal) => {
            const items = data.filter((i) => i.meal_type === meal);
            if (!items.length) return null;
            return (
              <li key={meal}>
                <span className="meta">{t(`meal_${meal}`)}</span>
                <span>
                  {items.map((i) => (
                    <span key={i.id} className="with-icon food-item">
                      <span className={`food-dot ${i.food_type}`} aria-label={t(i.food_type)} />
                      {i.food_name}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function LatestNews({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const { data } = useLoad<{ id: number; title: string; category: string; created_at: string }[]>(
    `/management/get/announcement/${propertyId}`,
  );
  return (
    <Section
      title={t('announcements')}
      Icon={MdCampaign}
      action={
        <Link className="link" to="/announcements">
          {t('seeAll')} <MdArrowForward aria-hidden />
        </Link>
      }
    >
      {!data || data.length === 0 ? (
        <p className="meta">{t('noAnnouncements')}</p>
      ) : (
        <ul className="figure-list">
          {data.slice(0, 3).map((a) => (
            <li key={a.id}>
              <span className="badge brand">{t(`cat_${a.category}`, a.category)}</span>
              <span>{a.title}</span>
              <small className="meta">{shortDate(a.created_at)}</small>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
