// src/app/features/monthly-entry/monthly-entry.service.ts
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../../core/supabase.service';
import { AuthService } from '../../core/auth.service';
import { MonthlySnapshot, SnapshotUpsertData, IncomeTransaction, IncomeFormData } from '../../core/models';
import { DemoModeService } from '../../core/demo-mode.service';
import { DEMO_SNAPSHOTS, DEMO_INCOME } from '../../core/demo-data';

/**
 * Day of the month from which an entry counts towards the following month.
 * From the 27th onward the snapshot opens the next accounting month, e.g. the
 * balance recorded on 27 November is the opening balance of December.
 */
const NEXT_MONTH_FROM_DAY = 27;

@Injectable({ providedIn: 'root' })
export class MonthlyEntryService {
  private supabase = inject(SupabaseService).client;
  private auth = inject(AuthService);
  private demoMode = inject(DemoModeService);

  /**
   * Date on which the snapshot for the given accounting month is recorded.
   * When the snapshot day is 27 or later it falls in the previous month:
   * `computeSnapshotDate(2026, 12, 27)` → `2026-11-27` (December's opening balance).
   */
  computeSnapshotDate(year: number, month: number, preferredDay: number): string {
    let snapshotYear = year;
    let snapshotMonth = month;

    if (preferredDay >= NEXT_MONTH_FROM_DAY) {
      const prev = new Date(year, month - 2, 1);
      snapshotYear = prev.getFullYear();
      snapshotMonth = prev.getMonth() + 1;
    }

    const mm = String(snapshotMonth).padStart(2, '0');
    const dd = String(preferredDay).padStart(2, '0');
    return `${snapshotYear}-${mm}-${dd}`;
  }

  /**
   * Accounting month that a given day belongs to. From the snapshot day onward
   * (only when it is 27 or later) entries count towards the following month,
   * so on 27 November the default month is December.
   */
  currentAccountingMonth(
    preferredDay: number,
    today: Date = new Date()
  ): { year: number; month: number } {
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    const rollsOver =
      preferredDay >= NEXT_MONTH_FROM_DAY && today.getDate() >= NEXT_MONTH_FROM_DAY;

    if (!rollsOver) return { year, month };

    const next = new Date(year, month, 1);
    return { year: next.getFullYear(), month: next.getMonth() + 1 };
  }

  async getSnapshotsForMonth(year: number, month: number): Promise<MonthlySnapshot[]> {
    if (this.demoMode.isDemo) {
      return DEMO_SNAPSHOTS.filter(s => s.year === year && s.month === month);
    }

    const { data, error } = await this.supabase
      .from('monthly_snapshots')
      .select('*')
      .eq('user_id', this.auth.userId)
      .eq('year', year)
      .eq('month', month);
    if (error) throw error;
    return (data ?? []) as MonthlySnapshot[];
  }

  async getIncomeForMonth(year: number, month: number): Promise<IncomeTransaction[]> {
    if (this.demoMode.isDemo) {
      return DEMO_INCOME.filter(i => i.year === year && i.month === month);
    }

    const { data, error } = await this.supabase
      .from('income_transactions')
      .select('*')
      .eq('user_id', this.auth.userId)
      .eq('year', year)
      .eq('month', month);
    if (error) throw error;
    return (data ?? []) as IncomeTransaction[];
  }

  async saveSnapshots(snapshots: SnapshotUpsertData[]): Promise<void> {
    if (this.demoMode.isDemo) return;

    if (snapshots.length === 0) return;
    const rows = snapshots.map(s => ({ ...s, user_id: this.auth.userId }));
    const { error } = await this.supabase
      .from('monthly_snapshots')
      .upsert(rows, { onConflict: 'user_id,account_id,year,month' });
    if (error) throw error;
  }

  async saveIncome(year: number, month: number, items: IncomeFormData[]): Promise<void> {
    if (this.demoMode.isDemo) return;

    const { error: delError } = await this.supabase
      .from('income_transactions')
      .delete()
      .eq('user_id', this.auth.userId)
      .eq('year', year)
      .eq('month', month);
    if (delError) throw delError;

    if (items.length === 0) return;

    const rows = items.map(i => ({ ...i, year, month, user_id: this.auth.userId }));
    const { error } = await this.supabase
      .from('income_transactions')
      .insert(rows);
    if (error) throw error;
  }
}
