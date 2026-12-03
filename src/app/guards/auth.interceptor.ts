import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  const isApi = req.url.startsWith(environment.webserviceurl);
  const isAuthCall = /\/auth\/(login|refresh|logout)(\?|$)/.test(req.url);

  const withToken = (r: typeof req) => {
    const token = auth.accessToken;
    return isApi && !isAuthCall && token
      ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : r;
  };

  const sentWith = auth.accessToken;

  return next(withToken(req)).pipe(
    catchError((err) => {
      if (err.status !== 401 || !isApi || isAuthCall || !auth.isLoggedIn()) {
        return throwError(() => err);
      }

      if (auth.accessToken && auth.accessToken !== sentWith) {
        return next(withToken(req));
      }

      return from(auth.refresh()).pipe(
        switchMap((ok) => (ok ? next(withToken(req)) : throwError(() => err))),
      );
    }),
  );
};
