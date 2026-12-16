import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  // Login and registration must be anonymous. A stale session (for example, a
  // buyer session before a seller signs in) must not change these requests.
  const isAuthRequest = /\/(?:auth|admin)\/(?:login|register)(?:\?|$)|\/sellers\/(?:login|register)(?:\?|$)/.test(request.url);
  const isPublicProductListing = /\/products(?:\?|$)/.test(request.url);
  const authorized = token && !isAuthRequest
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorized).pipe(catchError((error: unknown) => {
    // A failed sign-in should stay on the form and show its API error. It is
    // unrelated to any previous session that may still be in storage.
    if (!isAuthRequest && !isPublicProductListing && error instanceof HttpErrorResponse && error.status === 401 && auth.isAuthenticated()) {
      const role = auth.user()?.role;
      auth.clearOnUnauthorized();
      const loginPath = role === 'seller' ? '/seller/login' : role === 'admin' ? '/admin/login' : '/auth/login';
      const returnUrl = router.url.split('?')[0];
      void router.navigate([loginPath], returnUrl !== loginPath ? { queryParams: { returnUrl } } : undefined);
    }
    return throwError(() => error);
  }));
};
