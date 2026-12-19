import { useTranslation } from 'react-i18next';
import { MdCurrencyRupee } from 'react-icons/md';
import { useSearchParams } from 'react-router';
import { EmptyState, PageHeader, Segmented } from '../../components/ui';
import { useOwnerContext } from '../../lib/ownerContext';
import { PaymentList } from './PaymentList';
import type { Tab } from './types';

const OWNER_TABS: Tab[] = ['pending', 'todo', 'completed'];
const MANAGER_TABS: Tab[] = ['todo', 'completed'];

export function MoneyPage() {
  const { t } = useTranslation();
  const { property, can } = useOwnerContext();
  const [params, setParams] = useSearchParams();
  const TABS = can.approvePayments ? OWNER_TABS : MANAGER_TABS;
  const tab =
    TABS.find((value) => value === params.get('tab')) ?? (can.approvePayments ? 'pending' : 'todo');
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdCurrencyRupee />} text={t('moneyAfterActivation')} />;
  }

  return (
    <div className="page">
      <PageHeader title={t('navMoney')} subtitle={t('moneyHint')} Icon={MdCurrencyRupee}>
        <Segmented
          label={t('navMoney')}
          value={tab}
          onChange={(value) => setParams({ tab: value }, { replace: true })}
          options={TABS.map((value) => ({ value, label: t(`tab_${value}`) }))}
        />
      </PageHeader>
      <PaymentList key={`${property.id}-${tab}`} propertyId={property.id} tab={tab} />
    </div>
  );
}
