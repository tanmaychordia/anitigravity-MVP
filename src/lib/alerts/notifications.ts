import { formatINR } from '../format';
import type { UpcomingItem } from '../detect/analytics';

export type NotificationStatus =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied';

export function getNotificationStatus(): NotificationStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Request Notification permission and immediately show an in-app local reminder summary
 * for any renewals due within 3 days (or a confirmation notice). Falls back gracefully when denied.
 */
export async function requestAndTriggerRenewalNotification(
  upcoming: UpcomingItem[]
): Promise<{ status: NotificationStatus; message: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      status: 'unsupported',
      message:
        'Browser notifications are not supported here. Use "Export all (.ics)" to add calendar reminders instead.',
    };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = 'denied';
    }
  }

  if (permission !== 'granted') {
    return {
      status: 'denied',
      message:
        'Notifications are blocked in your browser. You can still download .ics calendar reminders anytime.',
    };
  }

  const urgent = upcoming.filter((u) => u.daysLeft >= 0 && u.daysLeft <= 3);
  const title =
    urgent.length > 0
      ? `${urgent.length} autopay renewal${urgent.length === 1 ? '' : 's'} due within 3 days`
      : 'Autopay Tracker reminders enabled';

  const body =
    urgent.length > 0
      ? urgent
          .slice(0, 3)
          .map(
            (u) =>
              `${u.subscription.merchantName} (${formatINR(u.subscription.currentAmount)}) in ${u.daysLeft}d`
          )
          .join(' · ')
      : 'You will see local reminders here whenever you open Autopay Tracker.';

  try {
    new Notification(title, { body });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.showNotification(title, { body });
    }
  }

  return {
    status: 'granted',
    message:
      urgent.length > 0
        ? `Sent reminder for ${urgent.length} renewal${urgent.length === 1 ? '' : 's'} due within 3 days.`
        : 'Reminders enabled! No renewals are due in the next 3 days.',
  };
}
