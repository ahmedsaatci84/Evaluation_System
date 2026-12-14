import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { TranslationService } from '../core/i18n/translation.service';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { AiChatWidgetComponent } from '../features/ai/ai-chat-widget.component';
import { initialsOf } from '../shared/utils/labels';

type Role = 'admin' | 'user' | 'guest';

interface NavItem {
  link: string;
  labelKey: string;
  icon: string;
  roles?: Role[];
  exact?: boolean;
}

interface NavGroup {
  labelKey: string;
  items: NavItem[];
}

const MOBILE_QUERY = '(max-width: 991.98px)';

/** Authenticated shell: grouped sidebar, sticky top bar (language, theme, user), footer, AI widget. */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe, AiChatWidgetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class LayoutComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);
  readonly theme = inject(ThemeService);
  private readonly document = inject(DOCUMENT);

  /** Desktop: sidebar docked/collapsed. Mobile: drawer open/closed. */
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);

  private readonly groups: NavGroup[] = [
    {
      labelKey: 'nav.groupOverview',
      items: [
        { link: '/dashboard/home', labelKey: 'nav.home', icon: 'bi-grid-1x2' },
        { link: '/evaluations/new', labelKey: 'nav.addEvaluation', icon: 'bi-plus-circle' },
        { link: '/evaluations', labelKey: 'nav.evaluations', icon: 'bi-clipboard-check', roles: ['admin', 'user'], exact: true },
      ],
    },
    {
      labelKey: 'nav.groupManage',
      items: [
        { link: '/training-sessions', labelKey: 'nav.trainingSessions', icon: 'bi-easel', roles: ['admin', 'user'] },
        { link: '/training-participants', labelKey: 'nav.trainingParticipants', icon: 'bi-person-plus', roles: ['admin', 'user'] },
        { link: '/professors', labelKey: 'nav.professors', icon: 'bi-mortarboard', roles: ['admin', 'user'] },
        { link: '/courses', labelKey: 'nav.courses', icon: 'bi-book', roles: ['admin', 'user'] },
        { link: '/participants', labelKey: 'nav.participants', icon: 'bi-people', roles: ['admin', 'user'] },
        { link: '/locations', labelKey: 'nav.locations', icon: 'bi-geo-alt', roles: ['admin', 'user'] },
        { link: '/contacts', labelKey: 'nav.contactMessages', icon: 'bi-inbox', roles: ['admin', 'user'] },
      ],
    },
    {
      labelKey: 'nav.groupAdmin',
      items: [
        { link: '/users', labelKey: 'nav.users', icon: 'bi-person-gear', roles: ['admin'] },
        { link: '/system-settings', labelKey: 'nav.systemSettings', icon: 'bi-sliders', roles: ['admin'] },
        { link: '/backup', labelKey: 'nav.databaseBackup', icon: 'bi-database', roles: ['admin'] },
      ],
    },
    {
      labelKey: 'nav.groupAccount',
      items: [
        { link: '/dashboard/me', labelKey: 'nav.dashboard', icon: 'bi-person-circle' },
        { link: '/about', labelKey: 'nav.about', icon: 'bi-info-circle' },
      ],
    },
  ];

  readonly nav = computed<NavGroup[]>(() => {
    const role = this.auth.role();
    return this.groups
      .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || (role !== null && i.roles.includes(role))) }))
      .filter((g) => g.items.length > 0);
  });

  readonly initials = computed(() => {
    const u = this.auth.user();
    return initialsOf(u?.fullName || u?.username || '?');
  });

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.mobileOpen.set(false));
  }

  toggleSidebar(): void {
    if (this.isMobile()) this.mobileOpen.update((v) => !v);
    else this.collapsed.update((v) => !v);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }

  private isMobile(): boolean {
    try {
      return !!this.document.defaultView?.matchMedia(MOBILE_QUERY).matches;
    } catch {
      return false;
    }
  }
}
