import { useTranslation } from 'react-i18next';
import { NotificationList } from '../../../shared/api/NotificationList.jsx';
import { useNotifications } from '../../../shared/api/live.js';
import Helpline from '../components/Helpline.jsx';

export default function Notifications() {
  const { t } = useTranslation();
  const query = useNotifications('reconnecting');
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('notifications.title')}</h1>
      </header>
      <NotificationList query={query} caseLink={() => '/farmer/messages'} />
      <Helpline className="self-start" />
    </>
  );
}
