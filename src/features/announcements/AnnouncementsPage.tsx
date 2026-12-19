import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  MdAlarm,
  MdBuild,
  MdCampaign,
  MdCelebration,
  MdDelete,
  MdEdit,
  MdInfo,
  MdWarning,
} from 'react-icons/md';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { EmptyState, IconTile, PageHeader, Segmented, type Tone } from '../../components/ui';
import { useConfirm } from '../../components/useConfirm';
import { api } from '../../lib/api';
import { shortDate } from '../../lib/format';
import { useOwnerContext } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';

/** Stored as these words by the mobile app too; each has one icon and colour. */
const CATEGORIES: Record<string, { Icon: IconType; tone: Tone }> = {
  General: { Icon: MdInfo, tone: 'neutral' },
  Notice: { Icon: MdCampaign, tone: 'brand' },
  Maintenance: { Icon: MdBuild, tone: 'amber' },
  Reminder: { Icon: MdAlarm, tone: 'amber' },
  Event: { Icon: MdCelebration, tone: 'green' },
  Emergency: { Icon: MdWarning, tone: 'red' },
};
const NAMES = Object.keys(CATEGORIES);
const look = (category: string) =>
  CATEGORIES[category] ?? { Icon: MdInfo, tone: 'neutral' as Tone };

interface Announcement {
  id: number;
  title: string;
  category: string;
  description: string;
  created_at: string;
}

export function AnnouncementsPage() {
  const { t } = useTranslation();
  const { property } = useOwnerContext();
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdCampaign />} text={t('afterActivation')} />;
  }
  return <Announcements key={property.id} propertyId={property.id} />;
}

function Announcements({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const { can } = useOwnerContext();
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<Announcement | 'new'>();
  const [failed, setFailed] = useState(false);
  const { ask, confirmBox } = useConfirm();
  const { data, error, reload } = useLoad<Announcement[]>(
    `/management/get/announcement/${propertyId}`,
  );
  const shown = (data ?? []).filter((a) => filter === 'all' || a.category === filter);

  async function remove(item: Announcement) {
    if (!(await ask(t('confirmDeleteAnnouncement', { title: item.title })))) return;
    setFailed(false);
    try {
      await api.delete(`/management/delete/announcement/${item.id}`);
      reload();
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="page">
      <PageHeader title={t('announcements')} subtitle={t('announcementsHint')} Icon={MdCampaign}>
        {can.postAnnouncements && (
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <MdCampaign aria-hidden /> {t('newAnnouncement')}
          </button>
        )}
      </PageHeader>

      <Segmented
        label={t('category')}
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('filter_all') },
          ...NAMES.map((name) => ({ value: name, label: t(`cat_${name}`), Icon: look(name).Icon })),
        ]}
      />

      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <EmptyState icon={<MdCampaign />} text={t('noAnnouncements')} />
      ) : (
        <ul className="feed">
          {shown.map((a) => {
            const { Icon, tone } = look(a.category);
            return (
              <li key={a.id} className={`card announcement ${tone}`}>
                <IconTile Icon={Icon} tone={tone} />
                <div className="announcement-body">
                  <div className="announcement-top">
                    <h2>{a.title}</h2>
                    <span className={`badge ${tone}`}>{t(`cat_${a.category}`, a.category)}</span>
                  </div>
                  <p>{a.description}</p>
                  <div className="announcement-foot">
                    <span className="meta">{shortDate(a.created_at)}</span>
                    {can.postAnnouncements && (
                      <span className="actions">
                        <button type="button" className="link" onClick={() => setEditing(a)}>
                          <MdEdit aria-hidden /> {t('edit')}
                        </button>
                        <button
                          type="button"
                          className="link danger-link"
                          onClick={() => void remove(a)}
                        >
                          <MdDelete aria-hidden /> {t('delete')}
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && can.postAnnouncements && (
        <Modal
          title={t(editing === 'new' ? 'newAnnouncement' : 'editAnnouncement')}
          onClose={() => setEditing(undefined)}
        >
          <AnnouncementForm
            propertyId={propertyId}
            item={editing === 'new' ? undefined : editing}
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

function AnnouncementForm({
  propertyId,
  item,
  onDone,
  onCancel,
}: {
  propertyId: number;
  item?: Announcement;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [category, setCategory] = useState(item?.category ?? '');
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = !category
      ? 'badCategory'
      : title.trim().length < 3
        ? 'badTitle'
        : !description.trim()
          ? 'badMessage'
          : null;
    setProblem(found);
    if (found) return;
    setBusy(true);
    const body = {
      property: propertyId,
      category,
      title: title.trim(),
      description: description.trim(),
    };
    try {
      if (item) await api.put(`/management/update/announcement/${item.id}`, body);
      else await api.post('/management/add/announcement', body);
      onDone();
    } catch {
      setProblem('errorGeneric');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      <fieldset>
        <legend>{t('category')}</legend>
        <div className="category-choice">
          {NAMES.map((name) => {
            const { Icon, tone } = look(name);
            return (
              <button
                key={name}
                type="button"
                className={tone}
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
              >
                <Icon aria-hidden />
                {t(`cat_${name}`)}
              </button>
            );
          })}
        </div>
      </fieldset>
      <label>
        {t('title')}
        <input value={title} maxLength={255} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        {t('message')}
        <textarea
          rows={6}
          maxLength={3000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <p className="meta with-icon">
        <MdInfo aria-hidden /> {t('announcementNote')}
      </p>
      {problem && (
        <p className="error" role="alert">
          {t(problem)}
        </p>
      )}
      <div className="panel-actions">
        <button className="button" disabled={busy}>
          {busy ? t('pleaseWait') : t(item ? 'save' : 'post')}
        </button>
        <button type="button" className="button secondary" disabled={busy} onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
