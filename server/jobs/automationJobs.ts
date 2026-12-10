import { db } from '../db/store.js';
import { releaseReservedInventory } from '../services/inventoryService.js';
import { generateId } from '../utils/crypto.js';

export async function runScheduledAutomations(): Promise<void> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  await db.mutate((state) => {
    // 1. Auto-expire promotions past expiresAt
    for (const promo of state.promotions) {
      if (promo.active && new Date(promo.expiresAt).getTime() < nowMs) {
        promo.active = false;
        state.auditLogs.unshift({
          id: generateId('aud'),
          actorId: 'system',
          actorEmail: 'scheduler@vespera.in',
          actorRole: 'system',
          action: 'PROMOTION_AUTO_EXPIRED',
          entityType: 'promotion',
          entityId: promo.id,
          details: `Promotion "${promo.title}" expired automatically at ${promo.expiresAt}.`,
          createdAt: nowIso,
        });
      }
    }

    // 2. Release expired unpaid checkout stock reservations
    for (const order of state.orders) {
      if (
        order.status === 'pending_payment' &&
        order.paymentStatus === 'unpaid' &&
        order.reservationExpiresAt &&
        new Date(order.reservationExpiresAt).getTime() < nowMs
      ) {
        releaseReservedInventory(
          state,
          order.items,
          order.orderNumber,
          `Reservation expired after ${state.settings.reservationWindowMinutes} minutes`
        );
        order.status = 'cancelled';
        order.paymentStatus = 'failed';
        order.updatedAt = nowIso;
        order.timeline.push({
          status: 'Cancelled',
          note: 'Checkout reservation window expired; inventory returned to available stock.',
          timestamp: nowIso,
        });
      }
    }
  });
}

let intervalRef: ReturnType<typeof setInterval> | null = null;

export function startAutomationJobs(): void {
  if (intervalRef) return;
  void runScheduledAutomations();
  intervalRef = setInterval(() => {
    void runScheduledAutomations();
  }, 60 * 1000);
}
