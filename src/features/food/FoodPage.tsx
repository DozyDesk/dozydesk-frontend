import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  MdAdd,
  MdBakeryDining,
  MdClose,
  MdDinnerDining,
  MdFreeBreakfast,
  MdLunchDining,
  MdRestaurantMenu,
} from 'react-icons/md';
import { LoadState } from '../../components/LoadState';
import { EmptyState, PageHeader, Segmented } from '../../components/ui';
import { api } from '../../lib/api';
import { useOwnerContext } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';

const DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
type Day = (typeof DAYS)[number];
const MEALS: { meal: Meal; Icon: IconType }[] = [
  { meal: 'breakfast', Icon: MdFreeBreakfast },
  { meal: 'lunch', Icon: MdLunchDining },
  { meal: 'snacks', Icon: MdBakeryDining },
  { meal: 'dinner', Icon: MdDinnerDining },
];
type Meal = 'breakfast' | 'lunch' | 'snacks' | 'dinner';

interface Item {
  id: number;
  food_name: string;
  food_type: 'veg' | 'nonveg';
  meal_type: Meal;
  weekday: Day;
}

const today = (): Day => DAYS[(new Date().getDay() + 6) % 7] ?? 'monday';

export function FoodPage() {
  const { t } = useTranslation();
  const { property } = useOwnerContext();
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdRestaurantMenu />} text={t('afterActivation')} />;
  }
  return <Food key={property.id} propertyId={property.id} />;
}

function Food({ propertyId }: { propertyId: number }) {
  const { t } = useTranslation();
  const { can } = useOwnerContext();
  const [day, setDay] = useState<Day>(today);
  const [failed, setFailed] = useState(false);
  const { data, error, reload } = useLoad<Item[]>(`/management/get/food-menu/${propertyId}`);

  async function remove(item: Item) {
    setFailed(false);
    try {
      await api.delete(`/management/delete/food-menu/${item.id}`);
      reload();
    } catch {
      setFailed(true);
    }
  }

  const items = (data ?? []).filter((i) => i.weekday === day);

  return (
    <div className="page">
      <PageHeader title={t('foodMenu')} subtitle={t('foodHint')} Icon={MdRestaurantMenu} />
      <div className="toolbar">
        <Segmented<Day>
          label={t('day')}
          value={day}
          onChange={setDay}
          options={DAYS.map((d) => ({
            value: d,
            label: t(`day_${d}`) + (d === today() ? ' •' : ''),
          }))}
        />
        <div className="legend">
          <span>
            <span className="food-dot veg" aria-hidden /> {t('veg')}
          </span>
          <span>
            <span className="food-dot nonveg" aria-hidden /> {t('nonveg')}
          </span>
        </div>
      </div>

      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : (
        <div className="meal-grid">
          {MEALS.map(({ meal, Icon }) => {
            const list = items.filter((i) => i.meal_type === meal);
            return (
              <section key={meal} className="card section meal">
                <header className="section-head">
                  <span className="icon-tile amber" aria-hidden>
                    <Icon />
                  </span>
                  <h2>{t(`meal_${meal}`)}</h2>
                  <span className="meta">{list.length}</span>
                </header>
                {list.length === 0 ? (
                  <p className="meta">{t('noFood')}</p>
                ) : (
                  <ul className="food-list">
                    {list.map((item) => (
                      <li key={item.id}>
                        <span
                          className={`food-dot ${item.food_type}`}
                          title={t(item.food_type)}
                          aria-label={t(item.food_type)}
                        />
                        <span className="grow">{item.food_name}</span>
                        {can.editFood && (
                          <button
                            type="button"
                            className="icon-button small"
                            aria-label={`${t('delete')} ${item.food_name}`}
                            title={t('delete')}
                            onClick={() => void remove(item)}
                          >
                            <MdClose aria-hidden />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {can.editFood && (
                  <AddFood propertyId={propertyId} day={day} meal={meal} onAdded={reload} />
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AddFood({
  propertyId,
  day,
  meal,
  onAdded,
}: {
  propertyId: number;
  day: Day;
  meal: Meal;
  onAdded: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [type, setType] = useState<'veg' | 'nonveg'>('veg');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setFailed(false);
    try {
      await api.post('/management/add/food-menu', {
        property: propertyId,
        food_name: name.trim(),
        food_type: type,
        meal_type: meal,
        weekday: day,
      });
      setName('');
      onAdded();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="add-food" onSubmit={(e) => void submit(e)}>
      <input
        aria-label={`${t('addFood')}: ${t(`meal_${meal}`)}`}
        placeholder={t('addFoodPlaceholder')}
        value={name}
        maxLength={255}
        onChange={(e) => setName(e.target.value)}
      />
      <button
        type="button"
        className={`food-toggle ${type}`}
        aria-label={t(type)}
        title={t('switchVeg')}
        onClick={() => setType(type === 'veg' ? 'nonveg' : 'veg')}
      >
        <span className={`food-dot ${type}`} aria-hidden />
        {t(type)}
      </button>
      <button type="submit" className="button small" disabled={busy || !name.trim()}>
        <MdAdd aria-hidden /> {t('add')}
      </button>
      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}
    </form>
  );
}
