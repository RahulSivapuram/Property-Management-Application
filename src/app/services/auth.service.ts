import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { environment } from '../../environment';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { NotificationService } from './notification.service';

export type RoleName =
  | 'super_admin'
  | 'admin'
  | 'manager'
  | 'accountant'
  | 'security';

export interface AuthUser {
  id: number;
  owner_id: number | null;
  full_name: string;
  email: string;
  phone: string | null;
  role_name: RoleName;
  building_ids: number[];
  is_active: boolean;
  must_change_password: boolean;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}
interface AuthResponse extends TokenResponse {
  user: AuthUser;
}
interface Session {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}
export interface SetupPayload {
  email: string;
  full_name: string;
  phone: string;
  password: string;
  setup_token: string;
}

export interface CreateUserRequest {
  full_name: string;
  email: string;
  phone?: string | null;
  role_name: RoleName;
  building_ids: number[];
}
export interface CreateUserResponse {
  user: AuthUser;
  temporary_password: string;
}
const KEY = 'pm_auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private base = environment.webserviceurl;

  notify = inject(NotificationService);

  private session = signal<Session | null>(this.load());
  private refreshing: Promise<boolean> | null = null;

  readonly user: any = computed(() => this.session()?.user ?? null);
  loggedInUser = computed(() => {
    const fullName = this.user()?.full_name?.trim() ?? '';

    return {
      name: fullName,
      initials: fullName
        ? fullName
            .split(/\s+/)
            .map((word: string) => word[0].toUpperCase())
            .join('')
        : '',
    };
  });
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly role = computed<RoleName | null>(
    () => this.user()?.role_name ?? this.user()?.role?.role_name ?? null,
  );
  readonly mustChangePassword = computed(
    () => this.user()?.must_change_password ?? false,
  );
  private router = inject(Router);
  private wasLoggedIn = this.session() !== null;

  private readonly IDLE_MS = environment.idleTime;
  private readonly IDLE_KEY = 'last_activity';

  private lastWrite = 0;
  private loggingOut = false;

  private access = signal<{ all: boolean; pages: string[] } | null>(null);
  private loading?: Promise<void>;

  ready() {
    return (this.loading ??= this.loadAccess());
  }

  private touch = () => {
    const now = Date.now();
    if (now - this.lastWrite < 5000) return;
    this.lastWrite = now;
    try {
      localStorage.setItem(this.IDLE_KEY, String(now));
    } catch {}
  };

  private startIdleWatch() {
    ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach((e) =>
      window.addEventListener(e, this.touch, { passive: true }),
    );
    setInterval(() => {
      if (!this.session() || this.loggingOut) return;
      const last = Number(localStorage.getItem(this.IDLE_KEY)) || Date.now();
      if (Date.now() - last > this.IDLE_MS) {
        this.loggingOut = true;
        this.logout().finally(() => (this.loggingOut = false));
      }
    }, 30_000);
  }

  private persist(s: Session, resetIdle = false) {
    this.session.set(s);
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      if (resetIdle) localStorage.setItem(this.IDLE_KEY, String(Date.now()));
    } catch {}
  }

  constructor() {
    this.startIdleWatch();
    window.addEventListener('storage', (e) => {
      if (e.key !== KEY) return;
      if (e.newValue === null) {
        this.session.set(null);
      } else {
        try {
          this.session.set(JSON.parse(e.newValue) as Session);
        } catch {}
      }
    });

    effect(() => {
      const loggedIn = this.session() !== null;
      if (this.wasLoggedIn && !loggedIn) {
        this.router.navigate(['/login'], { replaceUrl: true });
      }
      this.wasLoggedIn = loggedIn;
    });
  }

  private async loadAccess() {
    try {
      const m = await firstValueFrom(
        this.http.get<{ all_pages: boolean; pages: string[] }>(
          environment.webserviceurl + 'auth/me',
        ),
      );
      this.access.set({ all: m.all_pages, pages: m.pages });
    } catch {
      this.access.set(null);
    }
  }

  can = (key: string) => {
    const a = this.access();
    return !!a && (a.all || a.pages.includes(key));
  };

  resetAccess() {
    this.access.set(null);
    this.loading = undefined;
  }

  private syncFromStorage() {
    const fresh = this.load();
    if (fresh) this.session.set(fresh);
  }

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  hasRole(...roles: RoleName[]): boolean {
    const r = this.role();
    return r !== null && roles.includes(r);
  }

  async login(email: string, password: string): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${this.base}auth/login`, {
          email,
          password,
        }),
      );

      this.persist(
        {
          user: res.user,
          accessToken: res.access_token,
          refreshToken: res.refresh_token,
        },
        true,
      );
      this.resetAccess();

      this.notify.success('Login successful! Welcome back.');
    } catch (error) {
      this.notify.warning('Invalid Email or Password');
      console.log(error);
    }
  }

  async logout(): Promise<void> {
    const s = this.session();
    try {
      if (s) {
        await firstValueFrom(
          this.http.post(`${this.base}auth/logout`, {
            refresh_token: s.refreshToken,
          }),
        );
        this.resetAccess();
        localStorage.clear();
        sessionStorage.clear();
        this.notify.success('Logged Out Successfully');
      }
    } catch {
    } finally {
      this.clear();
    }
  }

  async logoutAll(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.base}auth/logout-all`, {}));
      this.notify.success('Logged Out Successfully');
    } catch {
    } finally {
      this.clear();
    }
  }

  refresh(): Promise<boolean> {
    if (this.refreshing) return this.refreshing;
    const stale = this.session()?.refreshToken;

    const withLock = <T>(fn: () => Promise<T>): Promise<T> =>
      navigator.locks ? navigator.locks.request('pm_refresh', fn) : fn();

    this.refreshing = withLock(async () => {
      this.syncFromStorage();
      const s = this.session();
      if (!s) return false;
      if (stale && s.refreshToken !== stale) return true;
      try {
        const t = await firstValueFrom(
          this.http.post<TokenResponse>(`${this.base}auth/refresh`, {
            refresh_token: s.refreshToken,
          }),
        );
        this.persist({
          ...s,
          accessToken: t.access_token,
          refreshToken: t.refresh_token,
        });
        return true;
      } catch (err: any) {
        if (err?.status === 401 || err?.status === 403) this.clear();
        return false;
      }
    }).finally(() => (this.refreshing = null));

    return this.refreshing;
  }

  // ---- storage helpers ----
  private load(): Session | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  }

  private clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    this.session.set(null);
  }

  //setup
  async needsSetup(): Promise<boolean> {
    try {
      const res = await firstValueFrom(
        this.http.get<{ needs_setup: boolean }>(
          `${this.base}setup/setup-status`,
        ),
      );
      return res.needs_setup;
    } catch {
      return false;
    }
  }

  async setup(payload: SetupPayload): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.base}setup/setup`, payload));
    } catch (e) {
      const status = (e as HttpErrorResponse).status;
      if (status === 403)
        this.notify.warning('Email or setup token is incorrect.');
      if (status === 404 || status === 409)
        this.notify.warning('An admin account already exists. Please sign in.');
      this.notify.error('Something went wrong. Please try again.');
    }
  }
}
