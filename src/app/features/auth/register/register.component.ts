// src/app/features/auth/register/register.component.ts
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslateModule, ButtonModule, InputTextModule, CardModule, MessageModule],
  template: `
    <div class="auth-page">
      <p-card>
        <div class="auth-logo">
          <img class="logo-img" src="assets/findmyfunds-logo.svg" alt="FindMyFunds" />
        </div>
        <p class="auth-tagline">Traccia il tuo patrimonio, mese per mese</p>
        <h2>{{ 'auth.register.title' | translate }}</h2>

        @if (errorMsg) {
          <p-message severity="error" [text]="errorMsg" styleClass="mb-3 w-full" />
        }
        @if (success) {
          <p-message severity="success" [text]="'auth.register.success_message' | translate" styleClass="mb-3 w-full" />
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="field">
            <label>{{ 'auth.register.email' | translate }}</label>
            <input pInputText formControlName="email" type="email" class="w-full" />
          </div>
          <div class="field">
            <label>{{ 'auth.register.password' | translate }}</label>
            <input pInputText formControlName="password" type="password" class="w-full" />
          </div>
          <p-button type="submit" [label]="'auth.register.submit' | translate"
                    [loading]="loading" styleClass="w-full mt-2" />
        </form>

        <p class="auth-link">
          {{ 'auth.register.has_account' | translate }}
          <a routerLink="/auth/login">{{ 'auth.register.login_link' | translate }}</a>
        </p>
      </p-card>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100dvh; display: flex; align-items: flex-start;
      justify-content: center; background: var(--canvas);
      padding: 1rem; padding-top: clamp(3rem, 10vh, 6rem);
    }
    :host ::ng-deep .p-card { width: 100%; max-width: 420px; }
    :host ::ng-deep .p-card .p-card-body { padding: 2rem; }
    :host ::ng-deep .p-inputtext { width: 100%; }
    .auth-logo {
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 0.5rem;
    }
    .logo-img { display: block; height: 44px; width: auto; }
    .auth-tagline {
      text-align: center; color: var(--muted); font-size: 0.875rem;
      margin: 0 0 1.5rem;
    }
    h2 {
      text-align: center; color: var(--ink);
      font-size: 1.375rem; font-weight: 600;
      margin: 0 0 1.5rem; letter-spacing: -0.01em;
    }
    .auth-form { display: flex; flex-direction: column; gap: 1rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    .auth-link { text-align: center; margin-top: 1.25rem; font-size: 0.875rem; color: var(--body); }
    a { color: var(--primary); font-weight: 500; }
  `],
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  loading = false;
  errorMsg = '';
  success = false;

  async onSubmit() {
    if (this.form.invalid) return;
    this.loading = true;
    this.errorMsg = '';
    try {
      await this.auth.signUp(this.form.value.email!, this.form.value.password!);
      this.success = true;
      // After email confirmation user will log in; redirect to login
      setTimeout(() => this.router.navigate(['/auth/login']), 3000);
    } catch (e: any) {
      this.errorMsg = e.message;
    } finally {
      this.loading = false;
    }
  }
}
