// src/app/shared/layout/shell/shell.component.ts
import { Component, DestroyRef, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { NavComponent } from '../nav/nav.component';
import { ProfileService } from '../../../core/profile.service';
import { DemoModeService } from '../../../core/demo-mode.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, NavComponent],
  template: `
    <div class="shell">
      <header class="nav-top">
        <app-nav mode="top" />
      </header>
      <main #content class="shell-content">
        <router-outlet />
      </main>
      <div class="nav-bottom">
        <app-nav mode="bottom" />
      </div>
    </div>
  `,
})
export class ShellComponent implements OnInit {
  private profileService = inject(ProfileService);
  private router = inject(Router);
  private demoMode = inject(DemoModeService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('content') private content?: ElementRef<HTMLElement>;

  constructor() {
    // The document doesn't scroll anymore: this container does. Angular's
    // built-in scroll restoration doesn't know about it, so reset it here.
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        const el = this.content?.nativeElement;
        if (el) {
          el.scrollTop = 0;
          el.scrollLeft = 0;
        }
      });
  }

  async ngOnInit() {
    if (this.demoMode.isDemo) return;
    try {
      const profile = await this.profileService.getProfile();
      if (!profile.onboarding_completed) {
        this.router.navigate(['/onboarding']);
      }
    } catch {
      // Profile not yet available — auth state may still be settling
    }
  }
}
