export type Category =
  | 'ott'
  | 'app_store'
  | 'investment'
  | 'insurance'
  | 'loan_emi'
  | 'utilities'
  | 'other';

export const CATEGORY_LABELS: Record<Category, string> = {
  ott: 'OTT & Entertainment',
  app_store: 'App Store / Play Store',
  investment: 'Investments (SIP)',
  insurance: 'Insurance',
  loan_emi: 'Loans & EMIs',
  utilities: 'Utilities & Telecom',
  other: 'Other',
};

export const CATEGORY_ORDER: Category[] = [
  'ott',
  'app_store',
  'investment',
  'insurance',
  'loan_emi',
  'utilities',
  'other',
];

export type PaymentRail = 'upi_autopay' | 'card_si' | 'nach' | 'unknown';

export const RAIL_LABELS: Record<PaymentRail, string> = {
  upi_autopay: 'UPI AutoPay',
  card_si: 'Card Standing Instruction',
  nach: 'NACH / e-Mandate',
  unknown: 'Auto-debit',
};

export const RAIL_EXPLANATIONS: Record<PaymentRail, string> = {
  upi_autopay:
    'Recurring payment approved inside a UPI app like Google Pay, PhonePe, Paytm, or BHIM.',
  card_si:
    'Standing instruction set on your credit or debit card (e-mandate registered via your bank card portal).',
  nach: 'National Automated Clearing House (NACH) — an automated bank-to-bank debit mandate commonly used for SIPs, EMIs, and insurance.',
  unknown: 'Recurring debit detected from your transaction history.',
};

export type MessageType =
  | 'mandate_created'
  | 'pre_debit'
  | 'debit'
  | 'mandate_revoked'
  | 'failed_debit'
  | 'irrelevant';

export type ImportSource = 'sample' | 'paste' | 'xml' | 'csv';

export interface RawMessage {
  id: string;
  source: ImportSource;
  sender?: string;
  body: string;
  /** Optional ISO date string (YYYY-MM-DD or full ISO) used as fallback date */
  timestamp?: string;
}

export interface ParsedMessage {
  id: string;
  raw: RawMessage;
  messageType: MessageType;
  amount: number | null;
  /** Normalized date in YYYY-MM-DD format */
  date: string | null;
  merchantRaw: string | null;
  merchantId: string | null;
  merchantName: string | null;
  category: Category;
  rail: PaymentRail;
  bank: string | null;
  reason: string;
}

export type Cadence = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'irregular';

export const CADENCE_LABELS: Record<Cadence, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
  irregular: 'Irregular',
};

export type Confidence = 'high' | 'medium' | 'low';

export type SubscriptionStatus = 'active' | 'paused' | 'revoked';

export type UserIntent = 'none' | 'keep' | 'plan_to_cancel' | 'not_sure';

export interface PriceChange {
  previousAmount: number;
  newAmount: number;
  changedOn: string;
  delta: number;
  summary: string;
}

export interface RecurringSubscription {
  id: string;
  merchantId: string;
  merchantName: string;
  category: Category;
  rail: PaymentRail;
  cadence: Cadence;
  status: SubscriptionStatus;
  currentAmount: number;
  monthlyNormalizedAmount: number;
  nextDebitDate: string | null;
  lastDebitDate: string | null;
  firstSeenDate: string;
  monthsActive: number;
  confidence: Confidence;
  confidenceReason: string;
  priceChange: PriceChange | null;
  cancelGuideId: string;
  logoInitial: string;
  transactions: ParsedMessage[];
  isManual: boolean;
  userIntent: UserIntent;
  isDismissed: boolean;
}

export interface SubscriptionOverride {
  id: string;
  customName?: string;
  category?: Category;
  userIntent?: UserIntent;
  isDismissed?: boolean;
}

export interface ManualSubscription {
  id: string;
  merchantName: string;
  category: Category;
  rail: PaymentRail;
  cadence: Exclude<Cadence, 'irregular'>;
  amount: number;
  nextDebitDate: string;
  userIntent?: UserIntent;
  createdAt: string;
}

export interface MerchantEntry {
  id: string;
  name: string;
  aliases: string[];
  category: Category;
  logoInitial: string;
  cancelGuideId: string;
  defaultRail?: PaymentRail;
}

export interface ImportSummary {
  totalMessagesRead: number;
  recurringCount: number;
  monthlyTotal: number;
  source: ImportSource;
  importedAt: string;
}

export interface AppDataSnapshot {
  version: 1;
  isSampleData: boolean;
  messages: RawMessage[];
  overrides: Record<string, SubscriptionOverride>;
  manualSubscriptions: ManualSubscription[];
  lastImport: ImportSummary | null;
}
