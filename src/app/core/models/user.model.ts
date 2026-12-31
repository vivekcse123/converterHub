export interface User {
  _id:         string;
  name:        string;
  email:       string;
  role:        'user' | 'premium' | 'admin' | 'superadmin' | 'editor' | 'support' | 'moderator';
  isActive:    boolean;
  isBanned:    boolean;
  isSuspended: boolean;
  banReason?:  string;
  subscription?: {
    /** Keep in step with the plan enum in backend models/User.js.
     *  'portfolio_yearly' is a PARTIAL plan: paid, but not Pro. */
    plan:                   'free' | 'monthly' | 'yearly' | 'lifetime' | 'portfolio_yearly';
    status:                 'free' | 'active' | 'past_due' | 'cancelled' | 'expired';
    razorpaySubscriptionId?: string;
    currentPeriodStart?:    string;
    currentPeriodEnd?:      string;
    cancelAtPeriodEnd?:     boolean;
    resumeCount?:           number;
    totalDownloads?:        number;
    grantedByAdmin?:        boolean;
    adminNotes?:            string;
    adminGrantedAt?:        string;
  };
  usage?: {
    conversionsToday:   number;
    aiRequestsToday:    number;
    totalConversions:   number;
    totalFilesUploaded: number;
    totalStorageUsed?:  number;
  };
  templatePurchases?: { templateId: string; purchasedAt: string }[];
  timezone?:     string;
  phone?:        string;
  avatar?:       string;
  lastLoginAt?:  string;
  loginCount?:   number;
  adminNotes?:   string;
  createdAt:     string;
  updatedAt:     string;
}

export interface AuthResponse {
  success:      boolean;
  message:      string;
  data: {
    user:         User;
    accessToken:  string;
    refreshToken: string;
    token:        string;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data:    T;
}

export interface PaginatedApiResponse<T = unknown> {
  success:    boolean;
  message:    string;
  data:       T[];
  pagination: { total: number; page: number; limit: number; pages: number };
}
