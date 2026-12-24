import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, isWithinInterval, parseISO, subDays } from 'date-fns';
import { Filter } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SearchEmptyState } from '@/components/ui/search-empty-state';
import { HistoryEmptyState } from '@/components/history/HistoryEmptyState';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PillTag } from '@/components/ui/PillTag';
import { StatusBadge, type StatusKind } from '@/components/ui/status-badge';
import type { DoseStatus } from '@/types';

const toStatusKind = (status: DoseStatus): StatusKind => {
  switch (status) {
    case 'TAKEN':
      return 'taken';
    case 'MISSED':
      return 'missed';
    case 'SKIPPED':
      return 'skipped';
    default:
      return 'pending';
  }
};

export const HistoryTable = () => {
  const { doseLogs, medicines } = useStore();

  const [dateRange, setDateRange] = useState('7');
  const [selectedMedicine, setSelectedMedicine] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());

  const filteredLogs = useMemo(() => {
    const days = parseInt(dateRange, 10);
    const startDate = subDays(new Date(), days);
    return doseLogs
      .filter((log) =>
        isWithinInterval(parseISO(log.scheduledTime), {
          start: startDate,
          end: new Date(),
        })
      )
      .filter((log) => selectedMedicine === 'all' || log.medicineId === selectedMedicine)
      .filter((log) => selectedStatus === 'all' || log.status === selectedStatus)
      .sort(
        (a, b) => new Date(b.scheduledTime).getTime() - new Date(a.scheduledTime).getTime()
      );
  }, [doseLogs, dateRange, selectedMedicine, selectedStatus]);

  const getMedicine = (id: string) => medicines.find((m) => m.id === id);

  const stats = useMemo(() => {
    const total = filteredLogs.length;
    const taken = filteredLogs.filter((l) => l.status === 'TAKEN').length;
    const missed = filteredLogs.filter((l) => l.status === 'MISSED').length;
    const skipped = filteredLogs.filter((l) => l.status === 'SKIPPED').length;
    const adherence = total > 0 ? Math.round((taken / total) * 100) : 100;
    return { total, taken, missed, skipped, adherence };
  }, [filteredLogs]);

  const chartData = useMemo(() => {
    const days = Math.min(14, parseInt(dateRange, 10));
    const points: { date: string; adherence: number; total: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const ymd = format(d, 'yyyy-MM-dd');
      const dayLogs = doseLogs.filter((l) => l.scheduledTime.startsWith(ymd));
      const dayTaken = dayLogs.filter((l) => l.status === 'TAKEN').length;
      const pct = dayLogs.length > 0 ? Math.round((dayTaken / dayLogs.length) * 100) : 0;
      points.push({
        date: format(d, 'MMM d'),
        adherence: pct,
        total: dayLogs.length,
      });
    }
    return points;
  }, [doseLogs, dateRange]);

  const calendarModifiers = useMemo(() => {
    const takenDates: Date[] = [];
    const missedDates: Date[] = [];
    for (const log of doseLogs) {
      const date = parseISO(log.scheduledTime);
      if (log.status === 'TAKEN') takenDates.push(date);
      if (log.status === 'MISSED') missedDates.push(date);
    }
    return { taken: takenDates, missed: missedDates };
  }, [doseLogs]);

  const selectedDayLogs = useMemo(() => {
    if (!selectedDay) return [];
    const ymd = format(selectedDay, 'yyyy-MM-dd');
    return doseLogs
      .filter((l) => l.scheduledTime.startsWith(ymd))
      .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  }, [doseLogs, selectedDay]);

  if (doseLogs.length === 0) {
    return <HistoryEmptyState />;
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Adherence</p>
            <p className="text-2xl font-bold tabular-nums text-primary mt-1">{stats.adherence}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total doses</p>
            <p className="text-2xl font-bold tabular-nums text-foreground mt-1">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Taken</p>
            <p className="text-2xl font-bold tabular-nums text-success mt-1">{stats.taken}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Missed</p>
            <p className="text-2xl font-bold tabular-nums text-destructive mt-1">{stats.missed}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Skipped</p>
            <p className="text-2xl font-bold tabular-nums text-muted-foreground mt-1">{stats.skipped}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList>
          <TabsTrigger value="list">Log table</TabsTrigger>
          <TabsTrigger value="chart">Adherence chart</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
        </TabsList>

        {/* Chart Tab */}
        <TabsContent value="chart">
          <Card>
            <CardHeader>
              <CardTitle>Daily adherence (%)</CardTitle>
            </CardHeader>
            <CardContent className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '10px',
                      color: 'hsl(var(--foreground))',
                    }}
                  />
                  <Bar
                    dataKey="adherence"
                    name="Adherence %"
                    fill="hsl(var(--primary))"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Calendar Tab */}
        <TabsContent value="calendar">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Dose calendar</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3">
                <Calendar
                  mode="single"
                  selected={selectedDay}
                  onSelect={setSelectedDay}
                  modifiers={calendarModifiers}
                  modifiersClassNames={{
                    taken: 'bg-success/20 text-success font-semibold rounded-md',
                    missed: 'bg-destructive/20 text-destructive font-semibold rounded-md',
                  }}
                />
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-success/30 border border-success/50" />
                    Taken logged
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-destructive/30 border border-destructive/50" />
                    Missed logged
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedDay ? format(selectedDay, 'EEEE, MMM d, yyyy') : 'Select a day'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedDayLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No dose logs recorded on this day.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {selectedDayLogs.map((log) => {
                      const med = getMedicine(log.medicineId);
                      return (
                        <li
                          key={log.id}
                          className="rounded-[10px] border border-border px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-foreground truncate">
                              {med?.name || 'Unknown medicine'}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {format(parseISO(log.scheduledTime), 'h:mm a')}
                              {log.notes ? ` · ${log.notes}` : ''}
                            </p>
                          </div>
                          <StatusBadge status={toStatusKind(log.status)} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Table / Cards Tab */}
        <TabsContent value="list">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Dose logs</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters((v) => !v)}
                  className="gap-2"
                >
                  <Filter size={15} aria-hidden="true" />
                  Filters
                </Button>
              </div>
            </CardHeader>

            {showFilters && (
              <CardContent className="pb-4 pt-0 border-b border-border">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="history-range">Time period</Label>
                    <Select value={dateRange} onValueChange={setDateRange}>
                      <SelectTrigger id="history-range">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">Last 7 days</SelectItem>
                        <SelectItem value="14">Last 14 days</SelectItem>
                        <SelectItem value="30">Last 30 days</SelectItem>
                        <SelectItem value="90">Last 90 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="history-med">Medicine</Label>
                    <Select value={selectedMedicine} onValueChange={setSelectedMedicine}>
                      <SelectTrigger id="history-med">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All medicines</SelectItem>
                        {medicines.map((med) => (
                          <SelectItem key={med.id} value={med.id}>
                            {med.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="history-status">Status</Label>
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger id="history-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="TAKEN">Taken</SelectItem>
                        <SelectItem value="MISSED">Missed</SelectItem>
                        <SelectItem value="SKIPPED">Skipped</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            )}

            <CardContent className="p-0">
              {filteredLogs.length === 0 ? (
                <div className="p-4">
                  <SearchEmptyState
                    searchQuery="your selected filters"
                    onClearSearch={() => {
                      setSelectedMedicine('all');
                      setSelectedStatus('all');
                      setDateRange('7');
                    }}
                    suggestions={medicines.slice(0, 3).map((m) => m.name)}
                  />
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="md:hidden space-y-2.5 p-4">
                    {filteredLogs.map((log) => {
                      const medicine = getMedicine(log.medicineId);
                      return (
                        <div
                          key={log.id}
                          className="rounded-2xl border border-border bg-background p-4 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {medicine && (
                                <PillTag
                                  color={medicine.colorTag}
                                  form={medicine.form}
                                  name={medicine.name}
                                  size="sm"
                                />
                              )}
                              <span className="font-semibold text-foreground truncate">
                                {medicine?.name || 'Unknown'}
                              </span>
                            </div>
                            <StatusBadge status={toStatusKind(log.status)} />
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {format(parseISO(log.scheduledTime), 'MMM d, yyyy · h:mm a')}
                          </p>
                          {log.notes && (
                            <p className="text-xs text-muted-foreground">Note: {log.notes}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table className="table-hover">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="table-header">Date</TableHead>
                          <TableHead className="table-header">Time</TableHead>
                          <TableHead className="table-header">Medicine</TableHead>
                          <TableHead className="table-header">Status</TableHead>
                          <TableHead className="table-header">Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredLogs.map((log) => {
                          const medicine = getMedicine(log.medicineId);
                          return (
                            <TableRow key={log.id}>
                              <TableCell className="table-cell tabular-nums">
                                {format(parseISO(log.scheduledTime), 'MMM d, yyyy')}
                              </TableCell>
                              <TableCell className="table-cell tabular-nums">
                                {format(parseISO(log.scheduledTime), 'h:mm a')}
                              </TableCell>
                              <TableCell className="table-cell">
                                <div className="flex items-center gap-2.5">
                                  {medicine && (
                                    <PillTag
                                      color={medicine.colorTag}
                                      form={medicine.form}
                                      name={medicine.name}
                                      size="sm"
                                    />
                                  )}
                                  <span className="font-medium">
                                    {medicine?.name || 'Unknown'}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="table-cell">
                                <StatusBadge status={toStatusKind(log.status)} />
                              </TableCell>
                              <TableCell className="table-cell max-w-[240px] truncate text-muted-foreground">
                                {log.notes || '—'}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
