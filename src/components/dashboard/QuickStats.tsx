import { useStore } from '@/store/useStore';
import { calculateAdherence, getTodaysDoses } from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { TrendingUp, AlertTriangle, Package, Calendar } from 'lucide-react';

export const QuickStats = () => {
  const { medicines, schedules, doseLogs, elderlyMode } = useStore();

  const todaysDoses = getTodaysDoses(medicines, schedules, doseLogs);
  const adherence = calculateAdherence(doseLogs, 7);

  const takenToday = todaysDoses.filter((d) => d.status === 'TAKEN').length;
  const totalToday = todaysDoses.length;

  const lowStockCount = medicines.filter((m) => {
    const stock = m.stockCount ?? 0;
    const threshold = m.refillThreshold ?? 10;
    return stock > 0 && stock <= threshold;
  }).length;

  const outOfStockCount = medicines.filter((m) => (m.stockCount ?? 0) === 0).length;

  const stats = [
    {
      label: "Today's progress",
      value: `${takenToday}/${totalToday}`,
      subtext: totalToday === 0 ? 'No doses scheduled' : 'doses taken',
      icon: Calendar,
      iconClasses: 'bg-primary/15 text-primary',
      valueClasses: 'text-foreground',
    },
    {
      label: '7-day adherence',
      value: `${adherence}%`,
      subtext: adherence >= 80 ? 'On track' : 'Needs attention',
      icon: TrendingUp,
      iconClasses: adherence >= 80 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning',
      valueClasses: adherence >= 80 ? 'text-success' : 'text-warning',
    },
    {
      label: 'Low stock',
      value: String(lowStockCount),
      subtext: lowStockCount === 1 ? 'medicine to refill' : 'medicines to refill',
      icon: Package,
      iconClasses: lowStockCount > 0 ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground',
      valueClasses: lowStockCount > 0 ? 'text-warning' : 'text-foreground',
    },
    {
      label: 'Out of stock',
      value: String(outOfStockCount),
      subtext: outOfStockCount === 0 ? 'All stocked' : 'refill needed',
      icon: AlertTriangle,
      iconClasses:
        outOfStockCount > 0 ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground',
      valueClasses: outOfStockCount > 0 ? 'text-destructive' : 'text-foreground',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className="bg-card border border-border">
            <CardContent className={cn('p-4 flex items-start justify-between gap-2', elderlyMode && 'p-5')}>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground truncate">{stat.label}</p>
                <p className={cn('text-2xl font-bold tabular-nums mt-1', stat.valueClasses)}>
                  {stat.value}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{stat.subtext}</p>
              </div>
              <div className={cn('w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0', stat.iconClasses)}>
                <Icon size={18} aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
