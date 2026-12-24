import { useState } from 'react';
import { Bell, AlertTriangle, Package, Users, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { formatDistanceToNow } from 'date-fns';
import type { NotificationType } from '@/types';

const notificationMeta: Record<
  NotificationType,
  { icon: typeof Bell; label: string; classes: string }
> = {
  DOSE_DUE: {
    icon: Clock,
    label: 'Dose due',
    classes: 'bg-primary/10 border-primary/25 text-primary',
  },
  MISSED_DOSE: {
    icon: AlertTriangle,
    label: 'Missed dose',
    classes: 'bg-destructive/10 border-destructive/25 text-destructive',
  },
  REFILL_WARNING: {
    icon: Package,
    label: 'Refill warning',
    classes: 'bg-warning/10 border-warning/25 text-warning',
  },
  CAREGIVER_ALERT: {
    icon: Users,
    label: 'Caregiver alert',
    classes: 'bg-muted border-border text-foreground',
  },
};

export const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const { notifications, markNotificationRead, clearNotifications, elderlyMode } = useStore();

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size={elderlyMode ? 'default' : 'icon'}
          className="relative gap-2"
          aria-label={unreadCount > 0 ? `Notifications: ${unreadCount} unread` : 'Notifications'}
          aria-expanded={open}
        >
          <Bell size={elderlyMode ? 22 : 19} aria-hidden="true" />
          {elderlyMode && <span>Alerts</span>}
          {unreadCount > 0 && (
            <span
              className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-destructive text-destructive-foreground text-[11px] font-semibold tabular-nums rounded-full flex items-center justify-center"
              aria-hidden="true"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-0 rounded-2xl border border-border bg-popover"
        align="end"
        role="dialog"
        aria-label="Notifications panel"
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground" id="notifications-heading">
            Notifications
          </h3>
          {notifications.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void clearNotifications()}
              className="text-xs text-muted-foreground h-8"
              aria-label="Mark all notifications as read"
            >
              Mark all read
            </Button>
          )}
        </div>

        <div
          className="max-h-80 overflow-y-auto divide-y divide-border"
          role="list"
          aria-labelledby="notifications-heading"
        >
          {notifications.length === 0 ? (
            <div className="p-6 text-center" role="status">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3 text-muted-foreground">
                <Bell className="w-5 h-5" aria-hidden="true" />
              </div>
              <h4 className="font-semibold text-foreground text-sm mb-1">No notifications yet</h4>
              <p className="text-xs text-muted-foreground">
                You'll see reminders and refill alerts here.
              </p>
            </div>
          ) : (
            notifications.slice(0, 10).map((notification) => {
              const meta = notificationMeta[notification.type];
              const Icon = meta.icon;
              return (
                <button
                  key={notification.id}
                  type="button"
                  className={cn(
                    'w-full text-left p-3.5 hover:bg-muted/60 transition-colors duration-150',
                    !notification.read && 'bg-accent/30'
                  )}
                  onClick={() => void markNotificationRead(notification.id)}
                  role="listitem"
                >
                  <div className="flex gap-3">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-[10px] border flex items-center justify-center shrink-0',
                        meta.classes
                      )}
                    >
                      <Icon size={15} aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground mb-0.5">
                        {meta.label}
                      </p>
                      <p
                        className={cn(
                          'text-sm text-foreground leading-snug',
                          !notification.read && 'font-medium'
                        )}
                      >
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(notification.createdAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
