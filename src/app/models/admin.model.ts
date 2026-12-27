export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: string[];
}

export interface AdminConfigCheck {
  key: string;
  isValid: boolean;
  message: string;
}

export interface AdminConfigHealth {
  checkedAtUtc: string;
  environment: string;
  isValid: boolean;
  databaseReachable: boolean;
  errors: string[];
  checks: AdminConfigCheck[];
}

export interface UserStats {
  total: number;
  active: number;
  deleted: number;
  verified: number;
  newLast24Hours: number;
}

export interface AdStats {
  total: number;
  active: number;
  inactive: number;
  sold: number;
  createdLast24Hours: number;
}

export interface ChatStats {
  totalMessages: number;
  unreadMessages: number;
  sentLast24Hours: number;
}

export interface PaymentStats {
  total: number;
  completed: number;
  blocked: number;
  rejected: number;
  last24Hours: number;
}

export interface AdminStats {
  checkedAtUtc: string;
  users: UserStats;
  ads: AdStats;
  chat: ChatStats;
  payments: PaymentStats;
}

export interface AdminOverview {
  configHealth: AdminConfigHealth;
  stats: AdminStats;
}
