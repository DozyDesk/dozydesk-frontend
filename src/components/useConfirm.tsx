import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';

interface Question {
  text: string;
  answer: (yes: boolean) => void;
}

/** A yes/no question in the app's own style. Render `confirmBox` once in the page. */
export function useConfirm() {
  const { t } = useTranslation();
  const [question, setQuestion] = useState<Question>();
  const ask = useCallback(
    (text: string) => new Promise<boolean>((answer) => setQuestion({ text, answer })),
    [],
  );
  const reply = (yes: boolean) => {
    question?.answer(yes);
    setQuestion(undefined);
  };

  const confirmBox = question && (
    <Modal variant="dialog" title={t('pleaseConfirm')} onClose={() => reply(false)}>
      <p>{question.text}</p>
      <div className="actions end">
        <button type="button" className="button secondary" onClick={() => reply(false)}>
          {t('cancel')}
        </button>
        <button type="button" className="button" onClick={() => reply(true)}>
          {t('yes')}
        </button>
      </div>
    </Modal>
  );

  return { ask, confirmBox };
}
