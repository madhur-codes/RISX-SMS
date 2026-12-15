export type DashboardTab =
  | "service"
  | "orders"
  | "child-panel"
  | "stats"
  | "balance"
  | "settings"
  | "affiliate";

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  role: string;
  telegramUsername: string | null;
  telegramConnected?: boolean;
  balance: number;
  currency: string;
  apiKey: string;
  referralCode: string;
  soundOnCode: boolean;
  soundOnNumber: boolean;
  emailNotifications: boolean;
  webhookUrl: string | null;
  webhookEnabled: boolean;
  webhookSecret: string | null;
  webhookFailCount: number;
}

export interface PublicConfig {
  siteName: string;
  upstreamConfigured: boolean;
  upiId: string;
  upiNote: string;
  cryptoAddress: string;
  cryptoFeePercent: number;
  affiliatePercent: number;
  supportTelegram: string;
  telegramBotUsername?: string;
  serviceNotices: Record<string, string>;
}

export interface ServiceItem {
  code: string;
  name: string;
  price: number;
  currency: string;
  available: number;
  multi_sms?: boolean;
  expires_in?: number;
}

export interface CountryOffer {
  country_code: string;
  country_name: string;
  flag?: string;
  price: number;
  upstream_price: number;
  qty: number;
}

export interface ProviderOffer {
  country_code: string;
  country_name: string;
  price: number;
  qty: number;
  operator_ids?: string[];
}

export interface OrderRecord {
  id: number;
  upstreamActivationId: string | null;
  serviceCode: string;
  serviceName: string;
  countryCode: string;
  countryName: string;
  phoneNumber: string | null;
  providerId: number | null;
  operatorId: string | null;
  sellPrice: number;
  currency: string;
  multiSms: boolean;
  status: string;
  otpCode: string | null;
  smsText: string | null;
  allSmsJson: string;
  cancelLockSeconds: number;
  refunded: boolean;
  expiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface OrderStats {
  totalOrders: number;
  completedCount: number;
  activeCount: number;
  cancelledCount: number;
  smsReceivedCount: number;
  totalSpent: number;
  successRate: number;
}

export interface TransactionRecord {
  id: string;
  type: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  referenceId: string | null;
  createdAt: string;
}

export interface DepositRequestRecord {
  id: string;
  method: string;
  amount: number;
  feeAmount: number;
  referenceCode: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
}
