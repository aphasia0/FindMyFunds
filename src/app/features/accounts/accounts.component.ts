// src/app/features/accounts/accounts.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { AccountsService } from './accounts.service';
import { AccountFormComponent } from './account-form/account-form.component';
import { Account, AccountFormData, AccountType } from '../../core/models';
import { DemoModeService } from '../../core/demo-mode.service';

const TYPE_OPTIONS: AccountType[] = ['cash', 'bond', 'etf', 'stock', 'asset'];

interface AccountGroup {
  type: AccountType;
  accounts: Account[];
  total: number;
}

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [TranslateModule, ButtonModule, DialogModule, AccountFormComponent],
  template: `
    <h1 class="page-title">{{ 'accounts.title' | translate }}</h1>

    @if (demoMode.isDemo) {
      <div class="demo-notice">
        <i class="pi pi-info-circle"></i>
        <span>Sei in modalità demo — i conti non sono modificabili.</span>
      </div>
    } @else {
      <div class="add-row">
        <p-button icon="pi pi-plus" [label]="'accounts.add' | translate"
                  (onClick)="openForm(null)" />
      </div>
    }

    @if (activeAccounts.length > 0) {
      <div class="filter-row">
        <button type="button" class="filter-chip" [class.active]="!selectedType"
                (click)="selectType(null)">
          {{ 'accounts.filter_all' | translate }}
        </button>
        @for (type of typeOptions; track type) {
          <button type="button" class="filter-chip" [class.active]="selectedType === type"
                  (click)="selectType(type)">
            {{ ('accounts.types.' + type) | translate }}
          </button>
        }
      </div>
    }

    @if (activeAccounts.length === 0) {
      <p class="text-muted">{{ 'accounts.no_accounts' | translate }}</p>
    } @else if (accountGroups.length === 0) {
      <p class="text-muted">{{ 'accounts.no_match' | translate }}</p>
    } @else {
      @for (group of accountGroups; track group.type) {
        <section class="account-group">
          <button type="button" class="group-header"
                  [attr.aria-expanded]="!isCollapsed(group.type)"
                  (click)="toggleGroup(group.type)">
            <i class="pi group-chevron"
               [class.pi-chevron-down]="!isCollapsed(group.type)"
               [class.pi-chevron-right]="isCollapsed(group.type)"></i>
            <span class="group-dot" [style.background]="'var(--color-' + group.type + ')'"></span>
            <span class="group-name">{{ ('accounts.types.' + group.type) | translate }}</span>
            <span class="group-count">{{ group.accounts.length }}</span>
            <span class="group-total">{{ formatBalance(group.total) }}</span>
          </button>

          @if (!isCollapsed(group.type)) {
            <div class="group-body">
              @for (account of group.accounts; track account.id) {
                <div class="fmf-card account-row">
                  <div class="account-info">
                    <span class="account-name">{{ account.name }}</span>
                    @if (account.asset_description) {
                      <span class="text-muted">— {{ account.asset_description }}</span>
                    }
                  </div>
                  <span class="account-balance" [class.negative]="(latestBalances.get(account.id) ?? 0) < 0">
                    {{ formatBalance(latestBalances.get(account.id)) }}
                  </span>
                  @if (!demoMode.isDemo) {
                    <div class="account-actions">
                      <p-button icon="pi pi-pencil" [label]="'accounts.edit' | translate"
                                severity="secondary" size="small" (onClick)="openForm(account)" />
                      <p-button icon="pi pi-inbox" [label]="'accounts.archive' | translate"
                                severity="secondary" size="small" (onClick)="openArchiveConfirm(account.id)" />
                    </div>
                  }
                </div>
              }
            </div>
          }
        </section>
      }
    }

    @if (archivedAccounts.length > 0) {
      <h2 class="section-title">{{ 'accounts.archived_section' | translate }}</h2>
      @for (account of archivedAccounts; track account.id) {
        <div class="fmf-card account-row archived">
          <span class="account-name">{{ account.name }}</span>
          @if (!demoMode.isDemo) {
            <div class="account-actions">
              <p-button icon="pi pi-refresh" [label]="'accounts.reactivate' | translate"
                        severity="secondary" size="small" (onClick)="reactivate(account.id)" />
              <p-button icon="pi pi-trash" [label]="'accounts.delete' | translate"
                        severity="danger" size="small" (onClick)="openDeleteConfirm(account.id)" />
            </div>
          }
        </div>
      }
    }

    <p-dialog [(visible)]="archiveDialogVisible" [modal]="true"
              [header]="'accounts.confirm_archive_header' | translate"
              [style]="{ width: '420px' }" [breakpoints]="{ '640px': '90vw' }"
              [draggable]="false" [resizable]="false">
      <p class="dialog-msg">{{ 'accounts.confirm_archive_msg' | translate }}</p>
      <ng-template pTemplate="footer">
        <p-button [label]="'accounts.form.cancel' | translate"
                  severity="secondary" (onClick)="archiveDialogVisible = false" />
        <p-button [label]="'accounts.archive' | translate" icon="pi pi-inbox"
                  [loading]="archiving" (onClick)="executeArchive()" />
      </ng-template>
    </p-dialog>

    <p-dialog [(visible)]="deleteDialogVisible" [modal]="true"
              [header]="'accounts.confirm_delete_header' | translate"
              [style]="{ width: '420px' }" [breakpoints]="{ '640px': '90vw' }"
              [draggable]="false" [resizable]="false">
      <p class="dialog-msg">{{ 'accounts.confirm_delete_msg' | translate }}</p>
      <ng-template pTemplate="footer">
        <p-button [label]="'accounts.form.cancel' | translate"
                  severity="secondary" (onClick)="deleteDialogVisible = false" />
        <p-button [label]="'accounts.delete' | translate" icon="pi pi-trash"
                  severity="danger" [loading]="deleting" (onClick)="executeDelete()" />
      </ng-template>
    </p-dialog>

    <app-account-form [(visible)]="formVisible" [editAccount]="editingAccount"
                      (saved)="onSaved($event)" />
  `,
  styles: [`
    .add-row { margin-bottom: 1rem; }
    .filter-row {
      display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem;
    }
    .filter-chip {
      appearance: none; border: 1px solid var(--hairline); background: var(--canvas);
      color: var(--ink); border-radius: var(--radius-full);
      padding: 0.45rem 0.85rem; font-size: 0.875rem; font-weight: 500;
      cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .filter-chip:hover { background: var(--surface-soft); border-color: var(--border-strong); }
    .filter-chip.active {
      background: var(--ink); color: #ffffff; border-color: var(--ink);
    }
    .demo-notice {
      display: flex; align-items: center; gap: 0.6rem;
      background: var(--surface-soft); border: 1px solid var(--hairline);
      border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 1rem;
      color: var(--body); font-size: 0.875rem;
    }
    .account-row {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 0.75rem; padding: 1rem 1.25rem;
      flex-wrap: wrap; gap: 0.75rem;
      transition: box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .account-row:hover { border-color: transparent; box-shadow: var(--shadow-card); }
    .account-info { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .account-name { font-weight: 600; font-size: 0.9375rem; color: var(--ink); }
    .account-actions { display: flex; gap: 0.5rem; }
    .account-balance {
      font-weight: 600; font-size: 1rem; color: var(--ink);
      white-space: nowrap; margin-left: auto; padding-right: 0.5rem;
      font-variant-numeric: tabular-nums;
    }
    .account-balance.negative { color: var(--negative); }
    .archived { opacity: 0.55; }

    /* Type hierarchy: collapsible groups with nested account cards */
    .account-group { margin-bottom: 1.5rem; }
    .group-header {
      display: flex; align-items: center; gap: 0.6rem; width: 100%;
      padding: 0.55rem 0.25rem; border: 0; border-bottom: 1px solid var(--hairline-soft);
      background: transparent; color: var(--ink); cursor: pointer; text-align: left;
    }
    .group-header:hover .group-name { color: var(--primary-active); }
    .group-chevron { font-size: 0.7rem; width: 0.9rem; color: var(--muted); }
    .group-dot { width: 9px; height: 9px; border-radius: 50%; flex: 0 0 auto; }
    .group-name { font-weight: 600; font-size: 0.9375rem; }
    .group-count {
      font-size: 0.75rem; font-weight: 600; color: var(--muted);
      background: var(--surface-soft); border: 1px solid var(--hairline-soft);
      border-radius: var(--radius-full); padding: 0.05rem 0.45rem;
    }
    .group-total {
      margin-left: auto; font-weight: 600; font-size: 0.9375rem;
      color: var(--ink); font-variant-numeric: tabular-nums;
    }
    .group-body {
      margin: 0.75rem 0 0 0.45rem; padding-left: 1rem;
      border-left: 2px solid var(--hairline-soft);
    }

    .dialog-msg { margin: 0; color: var(--body); line-height: 1.55; }
  `],
})
export class AccountsComponent implements OnInit {
  private service = inject(AccountsService);
  demoMode = inject(DemoModeService);

  activeAccounts: Account[] = [];
  archivedAccounts: Account[] = [];
  latestBalances = new Map<string, number>();
  selectedType: AccountType | null = null;
  typeOptions: AccountType[] = TYPE_OPTIONS;
  collapsedTypes = new Set<AccountType>();
  formVisible = false;
  editingAccount: Account | null = null;
  archiveDialogVisible = false;
  pendingArchiveId: string | null = null;
  archiving = false;
  deleteDialogVisible = false;
  pendingDeleteId: string | null = null;
  deleting = false;

  get accountGroups(): AccountGroup[] {
    const types = this.selectedType ? [this.selectedType] : this.typeOptions;
    return types
      .map(type => {
        const accounts = this.activeAccounts.filter(a => a.type === type);
        const total = accounts.reduce(
          (sum, a) => sum + (this.latestBalances.get(a.id) ?? 0),
          0
        );
        return { type, accounts, total };
      })
      .filter(group => group.accounts.length > 0);
  }

  isCollapsed(type: AccountType): boolean {
    return this.collapsedTypes.has(type);
  }

  toggleGroup(type: AccountType) {
    const next = new Set(this.collapsedTypes);
    if (next.has(type)) {
      next.delete(type);
    } else {
      next.add(type);
    }
    this.collapsedTypes = next;
  }

  selectType(type: AccountType | null) {
    this.selectedType = this.selectedType === type ? null : type;
  }

  async ngOnInit() {
    await this.load();
  }

  async load() {
    const [all, balances] = await Promise.all([
      this.service.getAllAccounts(),
      this.service.getLatestBalances(),
    ]);
    this.activeAccounts = all.filter(a => a.is_active);
    this.archivedAccounts = all.filter(a => !a.is_active);
    this.latestBalances = balances;
  }

  formatBalance(value: number | undefined): string {
    if (value === undefined) return '—';
    return '€ ' + value.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  openForm(account: Account | null) {
    this.editingAccount = account;
    this.formVisible = true;
  }

  async onSaved(dto: AccountFormData) {
    if (this.editingAccount) {
      await this.service.updateAccount(this.editingAccount.id, dto);
    } else {
      await this.service.createAccount(dto);
    }
    this.formVisible = false;
    await this.load();
  }

  openArchiveConfirm(id: string) {
    this.pendingArchiveId = id;
    this.archiveDialogVisible = true;
  }

  async executeArchive() {
    if (!this.pendingArchiveId) return;
    this.archiving = true;
    try {
      await this.service.setActive(this.pendingArchiveId, false);
      this.archiveDialogVisible = false;
      this.pendingArchiveId = null;
      await this.load();
    } finally {
      this.archiving = false;
    }
  }

  openDeleteConfirm(id: string) {
    this.pendingDeleteId = id;
    this.deleteDialogVisible = true;
  }

  async executeDelete() {
    if (!this.pendingDeleteId) return;
    this.deleting = true;
    try {
      await this.service.deleteAccount(this.pendingDeleteId);
      this.deleteDialogVisible = false;
      this.pendingDeleteId = null;
      await this.load();
    } finally {
      this.deleting = false;
    }
  }

  async reactivate(id: string) {
    await this.service.setActive(id, true);
    await this.load();
  }

}
