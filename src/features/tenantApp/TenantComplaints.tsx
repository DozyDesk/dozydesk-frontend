import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MdAdd, MdCheckCircle, MdFeedback, MdReportProblem } from 'react-icons/md';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { EmptyState, IconTile, PageHeader, Segmented } from '../../components/ui';
import { api } from '../../lib/api';
import { shortDate } from '../../lib/format';
import { useOwnerContext } from '../../lib/ownerContext';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';

interface Feedback {
  id: number;
  submitted_by: number;
  title: string;
  description: string;
  is_complain: boolean;
  complaint_status: 'open' | 'in_progress' | 'resolved' | 'rejected' | null;
  resolution_comment?: string | null;
  created_at: string;
}

const STATUS = {
  open: 'red',
  in_progress: 'amber',
  resolved: 'green',
  rejected: 'neutral',
} as const;

export function TenantComplaints() {
  const { t } = useTranslation();
  const { property } = useOwnerContext();
  const userId = useSession((s) => s.user?.id);
  const [adding, setAdding] = useState(false);
  const { data, error, reload } = useLoad<{ results: Feedback[] }>(
    `/management/all/feedback/my-properties?property_id=${property?.id ?? 0}&page_size=50`,
  );
  // The list holds everyone's posts in the PG; a tenant sees only their own.
  const mine = data?.results.filter((f) => f.submitted_by === userId);

  return (
    <div className="page">
      <PageHeader title={t('navComplaints')} subtitle={t('complaintsHint')} Icon={MdReportProblem}>
        <button type="button" className="button" onClick={() => setAdding(true)}>
          <MdAdd aria-hidden /> {t('raiseComplaint')}
        </button>
      </PageHeader>
      {!mine ? (
        <LoadState error={error} onRetry={reload} />
      ) : mine.length === 0 ? (
        <EmptyState icon={<MdCheckCircle />} text={t('noOwnComplaints')} />
      ) : (
        <ul className="feed">
          {mine.map((f) => {
            const tone = f.is_complain ? STATUS[f.complaint_status ?? 'open'] : 'green';
            return (
              <li key={f.id} className={`card announcement ${tone}`}>
                <IconTile Icon={f.is_complain ? MdReportProblem : MdFeedback} tone={tone} />
                <div className="announcement-body">
                  <div className="announcement-top">
                    <h2>{f.title}</h2>
                    <span className={`badge ${tone}`}>
                      {f.is_complain
                        ? t(`complaint_${f.complaint_status ?? 'open'}`)
                        : t('feedback')}
                    </span>
                  </div>
                  <p>{f.description}</p>
                  {f.resolution_comment && (
                    <p className="reply">
                      <strong>{t('reply')}:</strong> {f.resolution_comment}
                    </p>
                  )}
                  <span className="meta">{shortDate(f.created_at)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {adding && property && (
        <Modal title={t('raiseComplaint')} onClose={() => setAdding(false)}>
          <ComplaintForm
            propertyId={property.id}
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

function ComplaintForm({
  propertyId,
  onDone,
  onCancel,
}: {
  propertyId: number;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<'complaint' | 'feedback'>('complaint');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = title.trim().length < 3 ? 'badTitle' : !description.trim() ? 'badMessage' : null;
    setProblem(found);
    if (found) return;
    setBusy(true);
    try {
      await api.post('/management/add/feedback', {
        property: propertyId,
        title: title.trim(),
        description: description.trim(),
        is_complain: kind === 'complaint',
      });
      onDone();
    } catch {
      setProblem('errorGeneric');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      <Segmented
        label={t('type')}
        value={kind}
        onChange={setKind}
        options={[
          { value: 'complaint', label: t('complaint'), Icon: MdReportProblem },
          { value: 'feedback', label: t('feedback'), Icon: MdFeedback },
        ]}
      />
      <label>
        {t('title')}
        <input value={title} maxLength={255} autoFocus onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        {t('message')}
        <textarea
          rows={5}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      {problem && (
        <p className="error" role="alert">
          {t(problem)}
        </p>
      )}
      <div className="panel-actions">
        <button className="button" disabled={busy}>
          {busy ? t('pleaseWait') : t('send')}
        </button>
        <button type="button" className="button secondary" disabled={busy} onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
