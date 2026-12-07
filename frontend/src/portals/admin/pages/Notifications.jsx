import { useTranslation } from 'react-i18next';
import { NotificationList } from '../../../shared/api/NotificationList.jsx';
import { useNotifications } from '../../../shared/api/live.js';
import { PageHeader } from '../components/AdminBits.jsx';

export default function Notifications() {
  const { t } = useTranslation();
  const query = useNotifications('reconnecting');
  return (
    <>
      <PageHeader title={t('notifications.title')} />
      <div className="col-span-12 max-w-3xl">
        <NotificationList query={query} caseLink={(id) => `/admin/cases/${id}`} />
      </div>
    </>
  );
}
