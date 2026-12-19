import i18n from './i18n';

export const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(`${i18n.language}-IN`, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

/** Up to two capital letters from a name, for avatars. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();
