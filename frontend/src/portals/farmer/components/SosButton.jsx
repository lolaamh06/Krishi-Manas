import { Phone, Siren } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorText } from '../../../shared/api/errors.js';
import { useSos } from '../../../shared/api/hooks.js';
import { useHold } from '../../../shared/hooks/useHold.js';
import { Button, Card, Dialog, Icon } from '../../../shared/ui/index.js';
import Helpline from './Helpline.jsx';

export const HOLD_MS = 1500;
const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * SOS. Hold the button for about 1.5 seconds, or press Enter or Space to open a confirm dialog.
 * A failure is shown with Retry and the helpline, never silently dropped.
 */
export default function SosButton({ mitraPhone }) {
  const { t } = useTranslation();
  const sos = useSos();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  async function send() {
    setError(null);
    try {
      await sos.mutateAsync();
      setSent(true);
      setConfirming(false);
    } catch (failure) {
      setSent(false);
      setConfirming(false);
      setError(errorText(t, failure));
    }
  }

  const hold = useHold(HOLD_MS, send);

  function onKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setConfirming(true);
    }
  }

  return (
    <Card edge="crit">
      <Card.Body className="flex flex-col items-center gap-3 text-center">
        <h2 className="font-display text-h3 text-ink">{t('sos.title')}</h2>
        <p className="text-body-sm text-muted">{t('sos.hint')}</p>
        <button
          type="button"
          aria-label={t('sos.buttonLabel')}
          aria-describedby="sos-keyboard-hint"
          disabled={sos.isPending}
          onPointerDown={hold.start}
          onPointerUp={hold.stop}
          onPointerLeave={hold.stop}
          onPointerCancel={hold.stop}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={onKeyDown}
          className="relative inline-flex h-28 w-28 touch-none select-none items-center justify-center rounded-pill bg-crit text-on-fill active:scale-[0.98] motion-reduce:active:scale-100"
        >
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - hold.progress)}
            />
          </svg>
          <Icon icon={Siren} size={32} />
        </button>
        <p id="sos-keyboard-hint" className="text-caption text-muted">
          {t('sos.keyboardHint')}
        </p>
        {sos.isPending ? (
          <p role="status" className="text-body-sm text-ink">
            {t('sos.sending')}
          </p>
        ) : null}
        {sent ? (
          <div role="status" className="rounded-ctl bg-ok/15 p-3 text-body-sm text-ink">
            <p className="font-semibold">{t('sos.sentTitle')}</p>
            <p>{t('sos.sentBody')}</p>
          </div>
        ) : null}
        {error ? (
          <div role="alert" className="flex flex-col items-center gap-2 rounded-ctl bg-crit/10 p-3">
            <p className="text-body-sm font-medium text-crit-text">{t('sos.failed')}</p>
            <p className="text-body-sm text-ink">{error}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={send}>{t('common.retry')}</Button>
              {mitraPhone ? (
                <a
                  href={`tel:${mitraPhone}`}
                  className="inline-flex min-h-touch items-center gap-2 rounded-ctl border border-line-strong px-4 text-ink"
                >
                  <Icon icon={Phone} />
                  {t('sos.callMitra')}
                </a>
              ) : null}
              <Helpline />
            </div>
          </div>
        ) : null}
      </Card.Body>
      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('sos.confirmTitle')}
        description={t('sos.confirmBody')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" loading={sos.isPending} onClick={send}>
              {t('sos.confirmSend')}
            </Button>
          </>
        }
      >
        <p className="text-body-sm text-muted">{t('sos.confirmNote')}</p>
      </Dialog>
    </Card>
  );
}
