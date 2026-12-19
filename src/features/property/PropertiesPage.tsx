import { useTranslation } from 'react-i18next';
import { MdAddHome, MdApartment, MdEdit, MdPlace } from 'react-icons/md';
import { Link, Navigate } from 'react-router';
import { PageHeader } from '../../components/ui';
import { useOwnerContext } from '../../lib/ownerContext';

export function PropertiesPage() {
  const { t } = useTranslation();
  const { properties, can } = useOwnerContext();
  if (!can.manageProperties) return <Navigate to="/" replace />;

  return (
    <div className="page">
      <PageHeader title={t('myProperties')} Icon={MdApartment}>
        <Link to="/properties/new" className="button">
          <MdAddHome aria-hidden /> {t('addProperty')}
        </Link>
      </PageHeader>
      <ul className="grid">
        {properties.map((p) => (
          <li key={p.id}>
            <article className="card">
              <div className="card-head">
                <h2>{p.name}</h2>
                <span className={`badge ${p.is_active ? 'active' : 'inactive'}`}>
                  {t(p.is_active ? 'status_active' : 'status_inactive')}
                </span>
              </div>
              <p className="note">
                {t('propertySize', { city: p.city, rooms: p.rooms, beds: p.beds })}
              </p>
              <p className="meta with-icon">
                <MdPlace aria-hidden /> {p.address}
              </p>
              {!p.is_active && <p>{t('editAfterActivation')}</p>}
              {p.is_active && (
                <div className="card-foot">
                  <Link to={`/properties/${p.id}`} className="link">
                    <MdEdit aria-hidden /> {t('edit')}
                  </Link>
                </div>
              )}
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
