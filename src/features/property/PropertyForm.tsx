import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { api } from '../../lib/api';
import { useOwnerContext, type Property } from '../../lib/ownerContext';
import { AMENITIES, stepProblem, toForm, TYPES, type FormValues } from './fields';

export function PropertyFormPage() {
  const { id } = useParams();
  const { properties, can } = useOwnerContext();
  if (!can.manageProperties) return <Navigate to="/" replace />;
  if (!id) return <PropertyForm />;
  // The backend only allows changes to an active property.
  const property = properties.find((p) => p.id === Number(id) && p.is_active);
  if (!property) return <Link to="/properties">{'←'}</Link>;
  return <PropertyForm key={property.id} property={property} />;
}

/** Add or edit a property in three short steps. */
function PropertyForm({ property }: { property?: Property }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { onSaved } = useOwnerContext();
  const [values, setValues] = useState(() => toForm(property));
  const [step, setStep] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const digits = (value: string, length: number) => value.replace(/\D/g, '').slice(0, length);

  const field = (key: 'name' | 'address' | 'city' | 'state', max: number) => (
    <label>
      {t(`field_${key}`)}
      <input value={values[key]} maxLength={max} onChange={(e) => set(key, e.target.value)} />
    </label>
  );

  const number = (key: 'contact_number' | 'pincode' | 'floors' | 'rooms' | 'beds', max: number) => (
    <label>
      {t(`field_${key}`)}
      <input
        inputMode="numeric"
        value={values[key]}
        onChange={(e) => set(key, digits(e.target.value, max))}
      />
    </label>
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = stepProblem(step, values);
    setProblem(found);
    if (found) return;
    if (step < 2) return setStep(step + 1);

    setBusy(true);
    const body = {
      ...values,
      name: values.name.trim(),
      address: values.address.trim(),
      floors: Number(values.floors),
      rooms: Number(values.rooms),
      beds: Number(values.beds),
    };
    try {
      if (property) {
        await api.put(`/management/update/property/${property.id}`, body);
        onSaved(property.id);
      } else {
        const saved = await api.post<{ id: number }>('/management/add/property', body);
        onSaved(saved.id);
      }
      void navigate('/properties');
    } catch {
      setProblem('errorGeneric');
      setBusy(false);
    }
  }

  return (
    <form className="card page narrow form" onSubmit={(e) => void submit(e)} noValidate>
      <h1>{t(property ? 'editProperty' : 'addProperty')}</h1>
      <p className="note">{t('stepOf', { step: step + 1, total: 3 })}</p>
      <div className="steps" aria-hidden>
        {[0, 1, 2].map((n) => (
          <span key={n} className={n <= step ? 'done' : ''} />
        ))}
      </div>

      {step === 0 && (
        <>
          {field('name', 255)}
          <fieldset>
            <legend>{t('field_type')}</legend>
            <div className="choice">
              {TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={values.property_type === type}
                  onClick={() => set('property_type', type)}
                >
                  {t(`type_${type}`)}
                </button>
              ))}
            </div>
          </fieldset>
          {number('contact_number', 10)}
        </>
      )}

      {step === 1 && (
        <>
          {field('address', 500)}
          {field('city', 100)}
          {field('state', 100)}
          {number('pincode', 6)}
        </>
      )}

      {step === 2 && (
        <>
          {number('floors', 4)}
          {number('rooms', 4)}
          {number('beds', 4)}
          <fieldset>
            <legend>{t('field_amenities')}</legend>
            <div className="ticks">
              {AMENITIES.map((name) => (
                <label key={name}>
                  <input
                    type="checkbox"
                    checked={values.amenities.includes(name)}
                    onChange={(e) =>
                      set(
                        'amenities',
                        e.target.checked
                          ? [...values.amenities, name]
                          : values.amenities.filter((a) => a !== name),
                      )
                    }
                  />
                  {t(`amenity.${name}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <label>
            {t('field_description')}
            <textarea
              rows={3}
              maxLength={2000}
              value={values.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </label>
        </>
      )}

      {problem && (
        <p className="error" role="alert">
          {t(problem)}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? t('pleaseWait') : t(step < 2 ? 'next' : 'save')}
      </button>
      {step > 0 ? (
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => {
            setProblem(null);
            setStep(step - 1);
          }}
        >
          {t('previous')}
        </button>
      ) : (
        <Link to="/properties" className="link">
          {t('cancel')}
        </Link>
      )}
    </form>
  );
}
