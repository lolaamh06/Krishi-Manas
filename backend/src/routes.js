import { adminRoutes } from './modules/admin/index.js';
import { authRoutes } from './modules/auth/index.js';
import { caseRoutes } from './modules/cases/index.js';
import { checkinRoutes } from './modules/checkins/index.js';
import { documentRoutes } from './modules/documents/index.js';
import { farmerRoutes } from './modules/farmers/index.js';
import { messageRoutes } from './modules/messages/index.js';
import { mitraRoutes } from './modules/mitras/index.js';
import { notificationRoutes } from './modules/notifications/index.js';
import { schemeRoutes } from './modules/schemes/index.js';

/** Every route of the API, in registration order. The access-matrix test walks this list. */
export function buildRoutes(ctx) {
  return [
    ...authRoutes(ctx),
    ...farmerRoutes(ctx),
    ...checkinRoutes(ctx),
    ...caseRoutes(ctx),
    ...messageRoutes(ctx),
    ...notificationRoutes(ctx),
    ...schemeRoutes(ctx),
    ...documentRoutes(ctx),
    ...mitraRoutes(ctx),
    ...adminRoutes(ctx),
  ];
}
