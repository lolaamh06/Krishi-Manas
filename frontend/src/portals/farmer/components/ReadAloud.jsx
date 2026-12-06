import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../shared/ui/index.js';

/** Reads `text` aloud with the browser's speech synthesis. Says so plainly when the device cannot. */
export default function ReadAloud({ text }) {
  const { t, i18n } = useTranslation();
  const [unsupported, setUnsupported] = useState(false);

  function speak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setUnsupported(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div>
      <Button variant="ghost" size="sm" icon={Volume2} onClick={speak}>
        {t('checkin.readAloud')}
      </Button>
      {unsupported ? (
        <p role="status" className="text-caption text-muted">
          {t('checkin.readAloudUnsupported')}
        </p>
      ) : null}
    </div>
  );
}
