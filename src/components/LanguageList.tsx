import { useTranslation } from 'react-i18next';
import { MdCheckCircle } from 'react-icons/md';
import { LANGUAGES } from '../lib/i18n';

export function LanguageList() {
  const { t, i18n } = useTranslation();
  return (
    <div className="options" role="group" aria-label={t('language')}>
      {LANGUAGES.map(({ code, label, english }) => (
        <button
          key={code}
          type="button"
          className="option"
          aria-pressed={i18n.language === code}
          onClick={() => void i18n.changeLanguage(code)}
        >
          <span>
            <strong lang={code}>{label}</strong>
            <small lang="en">{english}</small>
          </span>
          {i18n.language === code && <MdCheckCircle aria-hidden />}
        </button>
      ))}
    </div>
  );
}
