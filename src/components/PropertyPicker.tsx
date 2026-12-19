import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdAddHome,
  MdApartment,
  MdCheck,
  MdSearch,
  MdSettings,
  MdUnfoldMore,
} from 'react-icons/md';
import { Link } from 'react-router';

export interface PickerProperty {
  id: number;
  name: string;
  city: string;
  is_active: boolean;
}

interface Props {
  properties: PickerProperty[];
  value: PickerProperty;
  onChange: (id: number) => void;
  /** Owners get links to manage and add properties. */
  manage?: boolean;
}

/**
 * The chosen property in the top bar. A searchable list instead of a dropdown,
 * so it still works with many properties.
 */
export function PropertyPicker({ properties, value, onChange, manage }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();
  const shown = properties.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q),
  );
  const index = Math.min(active, shown.length - 1);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  const pick = (id: number) => {
    onChange(id);
    setOpen(false);
    setQuery('');
  };

  // One property needs no list.
  if (properties.length < 2 && !manage) {
    return (
      <div className="picker static">
        <PropertyLabel property={value} />
      </div>
    );
  }

  return (
    <div
      className="picker"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <button
        type="button"
        className="picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('property')}: ${value.name}`}
        onClick={() => setOpen(!open)}
      >
        <PropertyLabel property={value} />
        <MdUnfoldMore aria-hidden className="picker-caret" />
      </button>
      {open && (
        <div className="picker-menu">
          {properties.length > 4 && (
            <label className="picker-search">
              <MdSearch aria-hidden />
              <input
                autoFocus
                aria-label={t('searchProperty')}
                placeholder={t('findProperty')}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  const item = shown.at(index);
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const step = e.key === 'ArrowDown' ? 1 : -1;
                    setActive((index + step + shown.length) % Math.max(shown.length, 1));
                  } else if (e.key === 'Enter' && item) {
                    e.preventDefault();
                    pick(item.id);
                  }
                }}
              />
            </label>
          )}
          <p className="picker-count">{t('propertyCount', { count: properties.length })}</p>
          <ul role="listbox" aria-label={t('property')}>
            {shown.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={p.id === value.id}
                  className={i === index ? 'focus' : undefined}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(p.id)}
                >
                  <PropertyLabel property={p} />
                  {p.id === value.id && <MdCheck aria-hidden className="picker-check" />}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="meta picker-empty">{t('noResults')}</li>}
          </ul>
          {manage && (
            <div className="picker-foot">
              <Link to="/properties" onClick={() => setOpen(false)}>
                <MdSettings aria-hidden /> {t('myProperties')}
              </Link>
              <Link to="/properties/new" onClick={() => setOpen(false)}>
                <MdAddHome aria-hidden /> {t('addProperty')}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PropertyLabel({ property: p }: { property: PickerProperty }) {
  const { t } = useTranslation();
  return (
    <span className="picker-label">
      <span className="icon-tile brand small" aria-hidden>
        <MdApartment />
      </span>
      <span className="picker-text">
        <strong>{p.name}</strong>
        <small>
          <span className={`dot ${p.is_active ? 'green' : 'amber'}`} aria-hidden />
          {p.city ? `${p.city} · ` : ''}
          {t(p.is_active ? 'status_active' : 'status_waiting')}
        </small>
      </span>
    </span>
  );
}
