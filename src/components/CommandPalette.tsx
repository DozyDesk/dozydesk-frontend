import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { MdKeyboardReturn, MdSearch } from 'react-icons/md';
import { useNavigate } from 'react-router';

export interface PaletteItem {
  key: string;
  label: string;
  hint?: string;
  Icon: IconType;
  to: string;
  group: string;
}

interface Props {
  placeholder: string;
  pages: PaletteItem[];
  /** Looks up records on the server; called after typing pauses. */
  search?: (query: string) => Promise<PaletteItem[]>;
}

/** The search button in the top bar; Ctrl+K or Cmd+K opens it from anywhere. */
export function CommandPalette(props: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button type="button" className="search-trigger" onClick={() => setOpen(true)}>
        <MdSearch aria-hidden />
        <span>{props.placeholder}</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open && (
        <Palette
          {...props}
          title={t('search')}
          onClose={() => setOpen(false)}
          onPick={(item) => {
            setOpen(false);
            void navigate(item.to);
          }}
        />
      )}
    </>
  );
}

function Palette({
  placeholder,
  pages,
  search,
  title,
  onClose,
  onPick,
}: Props & { title: string; onClose: () => void; onPick: (item: PaletteItem) => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<PaletteItem[]>([]);
  const [active, setActive] = useState(0);
  const q = query.trim().toLowerCase();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }, []);

  useEffect(() => {
    if (!search || q.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      search(q)
        .then((items) => live && setFound(items))
        .catch(() => live && setFound([]));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, search]);

  const items = [
    ...pages.filter((p) => !q || p.label.toLowerCase().includes(q)),
    ...(q.length >= 2 ? found : []),
  ];
  const index = Math.min(active, items.length - 1);
  const groups = [...new Set(items.map((i) => i.group))];

  function onKeyDown(e: React.KeyboardEvent) {
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((index + step + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = items.at(index);
      if (item) onPick(item);
    }
  }

  return (
    <dialog
      ref={ref}
      className="palette"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <label className="palette-input">
        <MdSearch aria-hidden />
        <input
          autoFocus
          aria-label={title}
          placeholder={placeholder}
          value={query}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
        />
        <kbd>Esc</kbd>
      </label>
      <div className="palette-list">
        {items.length === 0 && <p className="note palette-empty">{t('noMatches')}</p>}
        {groups.map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            {items
              .filter((i) => i.group === group)
              .map((item) => {
                const selected = items[index] === item;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={selected ? 'palette-item active' : 'palette-item'}
                    onMouseEnter={() => setActive(items.indexOf(item))}
                    onClick={() => onPick(item)}
                  >
                    <item.Icon aria-hidden />
                    <span>{item.label}</span>
                    {item.hint && <small>{item.hint}</small>}
                    {selected && <MdKeyboardReturn aria-hidden className="enter" />}
                  </button>
                );
              })}
          </section>
        ))}
      </div>
    </dialog>
  );
}
