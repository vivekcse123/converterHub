import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

export interface AdminCoupon {
  _id: string;
  code: string;
  description?: string | null;
  campaign?: string | null;
  discountType: 'percent' | 'fixed';
  discountValue?: number;
  maxDiscountPaise?: number | null;
  minPurchasePaise?: number | null;
  applicablePlans?: string[];
  startsAt?: string | null;
  expiresAt?: string | null;
  maxRedemptions?: number | null;
  perUserLimit?: number | null;
  newUsersOnly?: boolean;
  redeemedCount: number;
  heldCount?: number;
  discountedPaise: number;
  isActive: boolean;
  razorpayOfferId?: string | null;
  appliesToRecurring?: boolean;
  createdAt?: string;
}

export interface CouponAnalytics {
  totals: { redemptions: number; discountPaise: number; revenuePaise: number; grossPaise: number };
  byCoupon: Array<{
    code: string; campaign: string | null; isActive: boolean | null;
    redemptions: number; discountPaise: number; revenuePaise: number; uniqueUsers: number;
  }>;
  activeCoupons: number;
  planCatalogue: Array<{ plan: string; label: string; paise: number; recurring: boolean }>;
}

/** Admin-side coupon management. Separate from admin.service.ts so the
 *  marketing feature can evolve without touching the shared admin surface. */
@Injectable({ providedIn: 'root' })
export class AdminCouponService {
  private readonly api = inject(ApiService);

  list(params: { status?: string; campaign?: string; q?: string; page?: number; limit?: number } = {}) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') qs.set(k, String(v));
    const suffix = qs.toString() ? `?${qs}` : '';
    return firstValueFrom(this.api.get<any>(`admin/coupons${suffix}`))
      .then((r) => r.data as { coupons: AdminCoupon[]; total: number; page: number; limit: number });
  }

  analytics(since?: string) {
    const suffix = since ? `?since=${encodeURIComponent(since)}` : '';
    return firstValueFrom(this.api.get<any>(`admin/coupons/analytics${suffix}`))
      .then((r) => r.data as CouponAnalytics);
  }

  create(body: Partial<AdminCoupon>) {
    return firstValueFrom(this.api.post<any>('admin/coupons', body)).then((r) => r.data.coupon as AdminCoupon);
  }

  update(id: string, body: Partial<AdminCoupon>) {
    return firstValueFrom(this.api.patch<any>(`admin/coupons/${id}`, body)).then((r) => r.data.coupon as AdminCoupon);
  }

  setActive(id: string, isActive: boolean) {
    return firstValueFrom(this.api.patch<any>(`admin/coupons/${id}/active`, { isActive }))
      .then((r) => r.data.coupon as AdminCoupon);
  }

  remove(id: string) {
    return firstValueFrom(this.api.delete<any>(`admin/coupons/${id}`));
  }
}
