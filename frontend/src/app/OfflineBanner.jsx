import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus.js';
import { Icon } from '../shared/ui/Icon.jsx';

/** A strip across the top while the device is offline. Announced politely to assistive technology. */
export default function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  return (
    <div role="status" aria-live="polite">
      {online ? null : (
        <p className="flex items-center justify-center gap-2 bg-warn-chip px-4 py-2 text-body-sm font-medium text-on-warn-chip">
          <Icon icon={WifiOff} size={16} />
          {t('offline.banner')}
        </p>
      )}
    </div>
  );
}
