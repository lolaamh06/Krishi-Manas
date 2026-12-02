import clsx from 'clsx';
import { CircleCheck, Info, OctagonAlert, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';

const ToastContext = createContext(null);
const AUTO_DISMISS_MS = 5000;

const TONES = {
  ok: { icon: CircleCheck, className: 'text-ok-text' },
  warn: { icon: TriangleAlert, className: 'text-warn-text' },
  crit: { icon: OctagonAlert, className: 'text-crit-text' },
  info: { icon: Info, className: 'text-info-text' },
};

let nextId = 0;

/** Provides `useToast()`. Toasts sit in a polite live region and dismiss after five seconds. */
export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback(
    (id) => setToasts((list) => list.filter((item) => item.id !== id)),
    [],
  );
  const toast = useCallback(
    ({ title, description, tone = 'info' }) => {
      const id = (nextId += 1);
      setToasts((list) => [...list, { id, title, description, tone }]);
      setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label={t('toast.region')}
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 md:bottom-4 md:items-end"
      >
        {toasts.map((item) => {
          const tone = TONES[item.tone];
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-start gap-3 rounded-card border border-line bg-surface p-3 shadow-pop"
            >
              <Icon icon={tone.icon} className={clsx('mt-0.5 shrink-0', tone.className)} />
              <div className="min-w-0 flex-1">
                <p className="text-body font-semibold text-ink">{item.title}</p>
                {item.description ? (
                  <p className="text-body-sm text-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={t('toast.dismiss')}
                onClick={() => dismiss(item.id)}
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-ctl text-ink hover:bg-ink/10"
              >
                <Icon icon={X} size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
