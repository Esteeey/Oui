import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Notifications programmées, communes à tous les modules.
 * - Android / iOS natif : notifications locales (fonctionnent app fermée, sans serveur).
 * - Web : impossible de programmer une notification app fermée ; on affiche celles qui tombent pendant que
 *   la page est ouverte, et l'accueil montre de toute façon une invite tant que la saisie manque.
 */
export interface Planned {
  id: string; // unique, préfixé par l'id du module
  at: Date;
  title: string;
  body: string;
  url?: string; // route à ouvrir au toucher
}

const isWeb = Platform.OS === 'web';
const webTimers = new Map<string, ReturnType<typeof setTimeout>>();

if (!isWeb) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(ask = true): Promise<boolean> {
  if (isWeb) {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (!ask || Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  }
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Rappels',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!ask || !cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Remplace toutes les notifications d'un module (préfixe) par la liste donnée. */
export async function replaceScheduled(prefix: string, list: Planned[]) {
  const now = Date.now();
  const future = list.filter((p) => p.at.getTime() > now + 5000);
  if (isWeb) {
    webTimers.forEach((t, id) => id.startsWith(prefix) && (clearTimeout(t), webTimers.delete(id)));
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    for (const p of future) {
      const delay = p.at.getTime() - now;
      if (delay > 2 ** 31 - 1) continue;
      webTimers.set(
        p.id,
        setTimeout(() => {
          const n = new Notification(p.title, { body: p.body, tag: p.id });
          n.onclick = () => {
            window.focus();
            if (p.url) window.location.assign(p.url);
          };
        }, delay),
      );
    }
    return;
  }
  if (!(await ensurePermission(false))) return;
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    existing.filter((n) => n.identifier.startsWith(prefix)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const p of future) {
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      content: { title: p.title, body: p.body, data: { url: p.url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: 'reminders' },
    });
  }
}

/** Ouvre la route attachée à une notification touchée (app fermée ou ouverte). */
export function listenTaps(open: (url: string) => void): () => void {
  if (isWeb) return () => {};
  const handle = (r: Notifications.NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url === 'string') open(url);
  };
  Notifications.getLastNotificationResponseAsync().then(handle);
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}
