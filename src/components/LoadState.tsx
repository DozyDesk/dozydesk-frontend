import { useTranslation } from 'react-i18next';
import { MdCloudOff, MdRefresh } from 'react-icons/md';
import { ApiError } from '../lib/api';
import { EmptyState } from './ui';

/** Grey placeholders while loading, or a plain error with a retry button. */
export function LoadState({ error, onRetry }: { error?: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  if (!error) {
    return (
      <div className="skeleton" role="status" aria-label={t('pleaseWait')}>
        <span />
        <span />
        <span />
      </div>
    );
  }
  const offline = error instanceof ApiError && error.status === 0;
  return (
    <div role="alert">
      <EmptyState icon={<MdCloudOff />} text={t(offline ? 'errorNetwork' : 'errorGeneric')}>
        <button type="button" className="button" onClick={onRetry}>
          <MdRefresh aria-hidden /> {t('tryAgain')}
        </button>
      </EmptyState>
    </div>
  );
}
