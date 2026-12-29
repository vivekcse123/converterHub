import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEventType, HttpRequest } from '@angular/common/http';
import { Observable, map, filter, catchError, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { HttpCacheService } from './http-cache.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;
  private readonly cache = inject(HttpCacheService);

  constructor(private http: HttpClient) {}

  get<T>(path: string): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`);
  }

  /**
   * A GET whose response is shared for `ttlMs`, so repeated views and
   * concurrent callers don't each hit the network.
   *
   * Opt-in by design — see HttpCacheService. Do not use this for payment,
   * entitlement or auth responses: serving a stale subscription state could
   * show Pro features to an account that no longer has them.
   */
  getCached<T>(path: string, ttlMs = 30_000): Observable<T> {
    return this.cache.get<T>(`GET:${path}`, () => this.get<T>(path), ttlMs);
  }

  /** Drops cached GETs for a path or path prefix, after a mutation. */
  invalidate(pathOrPrefix: string): void {
    this.cache.invalidate(`GET:${pathOrPrefix}`);
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}/${path}`, body);
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${this.base}/${path}`, body);
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(`${this.base}/${path}`, body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(`${this.base}/${path}`);
  }

  uploadWithProgress<T>(path: string, formData: FormData): Observable<{ progress: number; result?: T }> {
    const req = new HttpRequest('POST', `${this.base}/${path}`, formData, { reportProgress: true });
    return this.http.request<T>(req).pipe(
      map((event): { progress: number; result?: T } | null => {
        if (event.type === HttpEventType.UploadProgress && event.total)
          return { progress: Math.round((100 * event.loaded) / event.total) };
        if (event.type === HttpEventType.Response)
          return { progress: 100, result: event.body as T };
        return null;
      }),
      filter((v): v is { progress: number; result?: T } => v !== null),
      catchError((err) => throwError(() => err))
    );
  }

  /** Fetch a cross-origin file as a blob for reliable download. */
  downloadBlob(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' }).pipe(
      catchError((err) => throwError(() => err))
    );
  }
}
