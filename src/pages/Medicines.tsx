import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { MedicineCard } from '@/components/medicines/MedicineCard';
import { MedicinesEmptyState } from '@/components/medicines/MedicinesEmptyState';
import { SearchEmptyState } from '@/components/ui/search-empty-state';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Plus, Search } from 'lucide-react';
import type { MedicineForm } from '@/types';

type StockFilter = 'all' | 'low' | 'out';

export const Medicines = () => {
  const { medicines = [], schedules = [] } = useStore();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [formFilter, setFormFilter] = useState<MedicineForm | 'all'>('all');

  const filteredMedicines = useMemo(() => {
    return medicines.filter((med) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        med.name.toLowerCase().includes(q) ||
        (med.nickname?.toLowerCase().includes(q) ?? false);

      const stock = med.stockCount ?? 0;
      const threshold = med.refillThreshold ?? 10;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'low' && stock > 0 && stock <= threshold) ||
        (stockFilter === 'out' && stock === 0);

      const matchesForm = formFilter === 'all' || med.form === formFilter;
      return matchesSearch && matchesStock && matchesForm;
    });
  }, [medicines, search, stockFilter, formFilter]);

  const getScheduleForMedicine = (medicineId: string) =>
    schedules.find((s) => s?.medicineId === medicineId);

  const filterChips: { value: StockFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'low', label: 'Low stock' },
    { value: 'out', label: 'Out of stock' },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1>My medicines</h1>
            <p className="text-sm text-muted-foreground tabular-nums mt-1">
              {medicines.length} medicine{medicines.length !== 1 ? 's' : ''} tracked
            </p>
          </div>
          <Link to="/medicines/new">
            <Button className="gap-2">
              <Plus size={18} aria-hidden="true" />
              Add medicine
            </Button>
          </Link>
        </div>

        {medicines.length > 0 && (
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
                size={18}
                aria-hidden="true"
              />
              <Input
                placeholder="Search by name or nickname..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                aria-label="Search medicines"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-[10px] border border-border bg-card p-1">
                {filterChips.map((chip) => (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => setStockFilter(chip.value)}
                    aria-pressed={stockFilter === chip.value}
                    className={cn(
                      'px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors duration-150',
                      stockFilter === chip.value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <Select
                value={formFilter}
                onValueChange={(v) => setFormFilter(v as MedicineForm | 'all')}
              >
                <SelectTrigger className="w-[150px] rounded-[10px]" aria-label="Filter by form">
                  <SelectValue placeholder="All forms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All forms</SelectItem>
                  <SelectItem value="tablet">Tablet</SelectItem>
                  <SelectItem value="capsule">Capsule</SelectItem>
                  <SelectItem value="liquid">Liquid</SelectItem>
                  <SelectItem value="injection">Injection</SelectItem>
                  <SelectItem value="inhaler">Inhaler</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {medicines.length === 0 ? (
          <MedicinesEmptyState />
        ) : filteredMedicines.length === 0 ? (
          <SearchEmptyState
            searchQuery={search || `${stockFilter} stock / ${formFilter}`}
            onClearSearch={() => {
              setSearch('');
              setStockFilter('all');
              setFormFilter('all');
            }}
            suggestions={medicines.slice(0, 3).map((m) => m.name)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMedicines.map((medicine) => (
              <MedicineCard
                key={medicine.id}
                medicine={medicine}
                schedule={getScheduleForMedicine(medicine.id)}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Medicines;
