import { useTranslation } from 'react-i18next';
import { MdCheckCircle, MdPerson, MdReportProblem } from 'react-icons/md';
import { EmptyState, Section } from '../../components/ui';
import { LoadState } from '../../components/LoadState';
import { useLoad } from '../../lib/useLoad';

interface Complaint {
  id: number;
  title: string;
  description: string;
  submitted_by_name: string;
  complaint_status: 'open' | 'in_progress' | 'resolved' | 'rejected';
}

/** The newest complaints that still need work, for the chosen property. */
export function Complaints({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  // The API cannot filter by status, so take the latest ones and drop the closed ones here.
  const { data, error, reload } = useLoad<{ results: Complaint[] }>(
    `/management/all/feedback/my-properties?property_id=${propertyId}&is_complain=true&page_size=20`,
  );
  const open = data?.results
    .filter((c) => c.complaint_status === 'open' || c.complaint_status === 'in_progress')
    .slice(0, 3);

  return (
    <Section title={t('complaints')} Icon={MdReportProblem} tone="red">
      {!open ? (
        <LoadState error={error} onRetry={reload} />
      ) : open.length === 0 ? (
        <EmptyState icon={<MdCheckCircle />} text={t('noComplaints')} />
      ) : (
        <ul className="complaint-list">
          {open.map((c) => (
            <li key={c.id}>
              <div className="complaint-top">
                <strong>{c.title}</strong>
                <span className={`badge ${c.complaint_status === 'open' ? 'red' : 'amber'}`}>
                  {t(`complaint_${c.complaint_status}`)}
                </span>
              </div>
              <p>{c.description}</p>
              <span className="meta with-icon">
                <MdPerson aria-hidden /> {c.submitted_by_name}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
