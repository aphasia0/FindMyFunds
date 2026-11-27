// src/app/features/monthly-entry/monthly-entry.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { MonthlyEntryService } from './monthly-entry.service';
import { SupabaseService } from '../../core/supabase.service';
import { AuthService } from '../../core/auth.service';

const mockClient = { from: () => ({ select: () => {}, delete: () => {}, upsert: () => {}, insert: () => {} }) };
const mockSupabase = { client: mockClient };
const mockAuth = { userId: 'user-1' };

describe('MonthlyEntryService', () => {
  let service: MonthlyEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MonthlyEntryService,
        { provide: SupabaseService, useValue: mockSupabase },
        { provide: AuthService, useValue: mockAuth },
      ],
    });
    service = TestBed.inject(MonthlyEntryService);
  });

  describe('computeSnapshotDate', () => {
    it('records the snapshot on the previous month when the day is 27 or later', () => {
      expect(service.computeSnapshotDate(2026, 12, 27)).toBe('2026-11-27');
    });

    it('rolls the year back for a January snapshot', () => {
      expect(service.computeSnapshotDate(2026, 1, 27)).toBe('2025-12-27');
    });

    it('keeps the same month when the day is before 27', () => {
      expect(service.computeSnapshotDate(2026, 1, 5)).toBe('2026-01-05');
    });

    it('treats day 28 as belonging to the next month as well', () => {
      expect(service.computeSnapshotDate(2025, 12, 28)).toBe('2025-11-28');
    });

    it('pads month and day with leading zeros', () => {
      expect(service.computeSnapshotDate(2026, 11, 5)).toBe('2026-11-05');
    });
  });

  describe('currentAccountingMonth', () => {
    it('moves to the next month from the 27th onward', () => {
      expect(service.currentAccountingMonth(27, new Date(2026, 10, 27)))
        .toEqual({ year: 2026, month: 12 });
    });

    it('keeps the current month before the 27th', () => {
      expect(service.currentAccountingMonth(27, new Date(2026, 10, 26)))
        .toEqual({ year: 2026, month: 11 });
    });

    it('rolls over the year in December', () => {
      expect(service.currentAccountingMonth(27, new Date(2026, 11, 27)))
        .toEqual({ year: 2027, month: 1 });
    });

    it('never shifts when the snapshot day is before 27', () => {
      expect(service.currentAccountingMonth(5, new Date(2026, 10, 27)))
        .toEqual({ year: 2026, month: 11 });
    });
  });
});
