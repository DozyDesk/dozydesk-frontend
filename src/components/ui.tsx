import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { MdArrowForward, MdChevronLeft, MdChevronRight, MdSearch } from 'react-icons/md';
import { Link } from 'react-router';
import { initials } from '../lib/format';

/** Colour meaning, the same everywhere: see "Design rules" in src/CLAUDE.md. */
export type Tone = 'neutral' | 'brand' | 'green' | 'red' | 'amber';

export function IconTile({
  Icon,
  tone = 'brand',
  large,
}: {
  Icon: IconType;
  tone?: Tone;
  large?: boolean;
}) {
  return (
    <span className={`icon-tile ${tone}${large ? ' large' : ''}`} aria-hidden>
      <Icon />
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  Icon,
  children,
}: {
  title: string;
  subtitle?: string;
  /** A short line above the title, such as today's date. */
  eyebrow?: string;
  /** The same icon as the page's menu item. */
  Icon?: IconType;
  children?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div className="page-title">
        {Icon && <IconTile Icon={Icon} large />}
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function SectionHead({
  title,
  Icon,
  tone,
  action,
}: {
  title: string;
  Icon: IconType;
  tone?: Tone;
  action?: ReactNode;
}) {
  return (
    <header className="section-head">
      <IconTile Icon={Icon} tone={tone} />
      <h2>{title}</h2>
      {action && <div className="section-action">{action}</div>}
    </header>
  );
}

/** A card with an icon title. Every block on a page uses this. */
export function Section({
  title,
  Icon,
  tone,
  action,
  children,
}: {
  title: string;
  Icon: IconType;
  tone?: Tone;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card section">
      <SectionHead title={title} Icon={Icon} tone={tone} action={action} />
      {children}
    </section>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; Icon?: IconType }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(({ value: v, label: text, Icon }) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {Icon && <Icon aria-hidden />}
          {text}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="searchbox">
      <MdSearch aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Pager({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation();
  if (total <= 1) return null;
  return (
    <div className="actions center">
      <button
        type="button"
        className="button secondary small"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <MdChevronLeft aria-hidden /> {t('previous')}
      </button>
      <span className="meta">
        {page} / {total}
      </span>
      <button
        type="button"
        className="button secondary small"
        disabled={page >= total}
        onClick={() => onChange(page + 1)}
      >
        {t('next')} <MdChevronRight aria-hidden />
      </button>
    </div>
  );
}

export function EmptyState({
  icon,
  text,
  children,
}: {
  icon: ReactNode;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="card empty-state">
      <span className="empty-icon" aria-hidden>
        {icon}
      </span>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  return (
    <span className={large ? 'avatar large' : 'avatar'} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function Meter({
  value,
  total,
  tone = 'brand',
}: {
  value: number;
  total: number;
  tone?: Tone;
}) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return (
    <span className={`meter ${tone}`} aria-hidden>
      <span style={{ width: `${percent}%` }} />
    </span>
  );
}

/** A key figure with an optional link to the page that explains it. */
export function Kpi({
  label,
  value,
  Icon,
  tone = 'neutral',
  to,
  linkLabel,
  children,
}: {
  label: string;
  value: ReactNode;
  Icon: IconType;
  tone?: Tone;
  to?: string;
  linkLabel?: string;
  children?: ReactNode;
}) {
  return (
    <article className="card kpi">
      <div className="kpi-top">
        <IconTile Icon={Icon} tone={tone} />
        <span className="kpi-label">{label}</span>
      </div>
      <strong className="kpi-value">{value}</strong>
      {children}
      {to && linkLabel && (
        <Link className="kpi-link" to={to}>
          {linkLabel} <MdArrowForward aria-hidden />
        </Link>
      )}
    </article>
  );
}

export type DetailRow = [label: string, value: ReactNode, Icon: IconType];

/** Label and value rows for side panels, each with an icon saying what it is. */
export function Details({ rows }: { rows: DetailRow[] }) {
  return (
    <dl className="details">
      {rows.map(([label, value, Icon]) => (
        <div key={label}>
          <dt>
            <Icon aria-hidden />
            {label}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
