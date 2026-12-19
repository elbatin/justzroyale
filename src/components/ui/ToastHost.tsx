import { ToastNotification, type Toast as ToastView } from '../notifications/ToastNotification';
import { useUIStore } from '../../stores/uiStore';

/**
 * Renders global toasts from uiStore (bottom-right).
 */
export function ToastHost() {
  const toasts = useUIStore((s) => s.toasts);
  const removeToast = useUIStore((s) => s.removeToast);

  const mapped: ToastView[] = toasts.map((t) => ({
    id: t.id,
    type: t.type,
    title: t.title ?? 'JustzRoyale',
    message: t.message,
    duration: t.duration,
  }));

  return <ToastNotification toasts={mapped} onDismiss={removeToast} />;
}
