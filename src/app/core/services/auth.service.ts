import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { Credentials, SessionUser, UserRole } from '../models/commerce.models';

const TOKEN_KEY = 'ecomm.auth.token';
const ROLE_KEY = 'ecomm.auth.role';
type UnknownRecord = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly userState = signal<SessionUser | null>(this.userFromToken());
  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userState());

  token(): string | null {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(TOKEN_KEY);
  }

  login(role: UserRole, credentials: Credentials): Observable<unknown> {
    const endpoint = role === 'seller' ? '/sellers/login' : '/auth/login';
    return this.api.post<unknown>(endpoint, credentials).pipe(tap(response => this.acceptSession(response, role)));
  }

  register(role: 'buyer' | 'seller', payload: { name: string; email: string; password: string }): Observable<unknown> {
    const endpoint = role === 'seller' ? '/sellers/register' : '/auth/register';
    return this.api.post<unknown>(endpoint, payload);
  }

  logout(): void {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(ROLE_KEY);
    }
    this.userState.set(null);
  }

  clearOnUnauthorized(): void {
    this.logout();
  }

  hasRole(role: UserRole): boolean {
    return this.userState()?.role === role;
  }

  isSellerApproved(): boolean | undefined {
    const user = this.userState();
    if (!user || user.role !== 'seller') return false;
    if (user.approved !== undefined) return user.approved;
    if (user.approvalStatus) return user.approvalStatus.toLowerCase() === 'approved';
    return undefined;
  }

  private acceptSession(response: unknown, fallbackRole: UserRole): void {
    const body = asRecord(response);
    const data = asRecord(body?.['data']) ?? body;
    const rawToken = readString(data, ['token', 'accessToken', 'access_token', 'jwt']);
    if (!rawToken) throw new Error('Login response did not include a JWT token. Check the backend response contract.');
    const token = rawToken.replace(/^Bearer\s+/i, '').trim();
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(TOKEN_KEY, token);
    const claims = decodeToken(token);
    const responseUser = asRecord(data?.['user']);
    const rawUser = { ...(claims ?? {}), ...(responseUser ?? {}) };
    // Use the role returned by the API/JWT. The selected login page is only a
    // UI hint and must not grant admin or seller access by itself.
    const user = toSessionUser(rawUser, fallbackRole);
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(ROLE_KEY, user.role);
    this.userState.set(user);
  }

  private userFromToken(): SessionUser | null {
    const token = this.token();
    const claims = token ? decodeToken(token) : null;
    if (!claims) return null;
    const savedRole = typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(ROLE_KEY);
    const fallbackRole: UserRole = savedRole === 'seller' || savedRole === 'admin' || savedRole === 'buyer' ? savedRole : 'buyer';
    const user = toSessionUser(claims, fallbackRole);
    return savedRole === 'seller' || savedRole === 'admin' || savedRole === 'buyer'
      ? { ...user, role: savedRole }
      : user;
  }
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = asRecord(error.error);
    const errors = body?.['errors'];
    if (Array.isArray(errors) && errors.length) {
      const messages = errors.map(item => {
        if (typeof item === 'string') return item;
        return readString(asRecord(item), ['message']) ?? '';
      }).filter(Boolean);
      if (messages.length) return [...new Set(messages)].join('. ');
    }
    const message = readString(body, ['message']);
    if (message) return message;
    const errorValue = body?.['error'];
    if (typeof errorValue === 'string') return errorValue;
    const nested = readString(asRecord(errorValue), ['message']);
    if (nested) return nested;
    if (errors && typeof errors === 'object') {
      const first = Object.values(errors as Record<string, unknown>)[0];
      if (Array.isArray(first) && first.length) return String(first[0]);
      if (first) return String(first);
    }
    if (error.status === 0) return 'Could not reach the API. Check the backend URL and that the server is running.';
    return `Request failed (${error.status}). Please try again.`;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === 'object' ? value as UnknownRecord : null;
}

function readString(record: UnknownRecord | null, keys: string[]): string | null {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function decodeToken(token: string): UnknownRecord | null {
  try {
    const payload = token.split('.')[1];
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    return asRecord(JSON.parse(atob(normalized)));
  } catch {
    return null;
  }
}

function toSessionUser(source: UnknownRecord, fallbackRole: UserRole): SessionUser {
  const roleText = readString(source, ['role', 'userRole', 'userType', 'type'])?.toLowerCase();
  const role: UserRole = roleText === 'admin' || roleText === 'seller' || roleText === 'buyer' ? roleText : fallbackRole;
  const approvedValue = source['approved'];
  const approvalStatus = readString(source, ['approvalStatus', 'sellerStatus', 'status']) ?? undefined;
  return {
    id: readString(source, ['_id', 'id', 'sub']) ?? undefined,
    name: readString(source, ['name', 'fullName']) ?? undefined,
    email: readString(source, ['email']) ?? undefined,
    role,
    approved: typeof approvedValue === 'boolean' ? approvedValue : undefined,
    approvalStatus
  };
}
