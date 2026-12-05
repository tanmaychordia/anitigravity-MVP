import { describe, expect, it } from 'vitest';
import {
  detectBank,
  detectRail,
  extractAmount,
  extractDate,
  parseMessage,
  splitPastedMessages,
} from '@/lib/parser';
import { generateSampleDataset } from '@/lib/sample/dataset';
import type { MessageType, PaymentRail } from '@/lib/types';

interface ParserFixture {
  name: string;
  sender?: string;
  body: string;
  timestamp?: string;
  expectedType: MessageType;
  expectedAmount?: number | null;
  expectedDate?: string | null;
  expectedMerchantId?: string | null;
  expectedRail?: PaymentRail;
  expectedBank?: string | null;
}

const FIXTURES: ParserFixture[] = [
  // --- DEBITS (22 fixtures across banks, rails, amount & date formats) ---
  {
    name: 'HDFC Credit Card SI Netflix (Rs. with decimals, DD-MM-YY)',
    sender: 'VM-HDFCBK',
    body: 'Alert: Rs.649.00 debited from HDFC Bank Credit Card XX4821 at NETFLIX.COM on 05-12-26 via Standing Instruction. Avl Limit Rs.1,42,350.',
    expectedType: 'debit',
    expectedAmount: 649,
    expectedDate: '2026-12-05',
    expectedMerchantId: 'netflix',
    expectedRail: 'card_si',
    expectedBank: 'HDFC Bank',
  },
  {
    name: 'ICICI UPI AutoPay Spotify (Rs., DD-Mon-YY)',
    sender: 'AX-ICICIB',
    body: 'ICICI Bank Acct XX7319 debited for Rs. 139.00 on 14-Nov-26; UPI AutoPay to Spotify India. Avl Bal Rs.68,420.50.',
    expectedType: 'debit',
    expectedAmount: 139,
    expectedDate: '2026-11-14',
    expectedMerchantId: 'spotify',
    expectedRail: 'upi_autopay',
    expectedBank: 'ICICI Bank',
  },
  {
    name: 'SBI UPI AutoPay YouTube Premium (INR, DD/MM/YYYY)',
    sender: 'JD-SBIUPI',
    body: 'Dear UPI user A/C X5192 debited by INR 149.00 on date 02/11/2026 trf to YouTube Premium via UPI AutoPay Refno 50918231.',
    expectedType: 'debit',
    expectedAmount: 149,
    expectedDate: '2026-11-02',
    expectedMerchantId: 'youtube-premium',
    expectedRail: 'upi_autopay',
    expectedBank: 'SBI',
  },
  {
    name: 'Axis Bank NACH Zerodha Coin (Rs without dot, commas)',
    sender: 'VK-AXISBK',
    body: 'Rs 3,000.00 debited from Axis Bank A/c XX2094 on 10/10/2026. Info: ACH/DR/Zerodha Coin SIP. Avl Bal Rs 72,300.',
    expectedType: 'debit',
    expectedAmount: 3000,
    expectedDate: '2026-10-10',
    expectedMerchantId: 'zerodha-coin',
    expectedRail: 'nach',
    expectedBank: 'Axis Bank',
  },
  {
    name: 'HDFC NACH Groww SIP (₹ symbol, commas, DD Mon)',
    sender: 'VM-HDFCBK',
    body: 'HDFC Bank: ₹5,000 auto-debited from A/c XX4102 on 05 Dec towards Groww Mutual Fund via NACH e-Mandate. Bal ₹1,12,450.',
    timestamp: '2026-12-05',
    expectedType: 'debit',
    expectedAmount: 5000,
    expectedDate: '2026-12-05',
    expectedMerchantId: 'groww-sip',
    expectedRail: 'nach',
    expectedBank: 'HDFC Bank',
  },
  {
    name: 'Kotak UPI AutoPay Airtel (Sent Rs., DD-MM-YY)',
    sender: 'AD-KOTAKB',
    body: 'Sent Rs.943.50 from Kotak Bank AC X8821 to Bharti Airtel via UPI AutoPay on 19-11-26. UPI Ref 61829341.',
    expectedType: 'debit',
    expectedAmount: 943.5,
    expectedDate: '2026-11-19',
    expectedMerchantId: 'airtel',
    expectedRail: 'upi_autopay',
    expectedBank: 'Kotak Mahindra Bank',
  },
  {
    name: 'IDFC FIRST Bank Loan EMI NACH (large Indian comma format)',
    sender: 'JX-IDFCFB',
    body: 'IDFC FIRST Bank: EMI of ₹1,14,250.00 for IDFC FIRST Loan debited from A/c XX3301 on 01-12-2026 via NACH.',
    expectedType: 'debit',
    expectedAmount: 114250,
    expectedDate: '2026-12-01',
    expectedMerchantId: 'idfc-loan-emi',
    expectedRail: 'nach',
    expectedBank: 'IDFC FIRST Bank',
  },
  {
    name: 'Amex Credit Card Apple.com/bill (INR, Mon DD YYYY)',
    sender: 'TM-AMEXIN',
    body: 'INR 195.00 charged on your American Express Card ending 1004 at APPLE.COM/BILL on Nov 12, 2026.',
    expectedType: 'debit',
    expectedAmount: 195,
    expectedDate: '2026-11-12',
    expectedMerchantId: 'apple-subscriptions',
    expectedRail: 'card_si',
    expectedBank: 'Amex',
  },
  {
    name: 'HDFC ERGO yearly insurance NACH debit',
    sender: 'VM-HDFCBK',
    body: 'Rs.18,450.00 auto-debited from HDFC Bank A/c XX4102 on 15-10-26 towards HDFC ERGO annual policy via NACH.',
    expectedType: 'debit',
    expectedAmount: 18450,
    expectedDate: '2026-10-15',
    expectedMerchantId: 'hdfc-ergo',
    expectedRail: 'nach',
    expectedBank: 'HDFC Bank',
  },
  {
    name: 'JioHotstar annual renewal UPI AutoPay',
    sender: 'VK-AXISBK',
    body: 'INR 1,499.00 debited from Axis Bank A/c XX2094 on 05-09-26 towards Disney+ Hotstar UPI AutoPay.',
    expectedType: 'debit',
    expectedAmount: 1499,
    expectedDate: '2026-09-05',
    expectedMerchantId: 'jiohotstar',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Google Play subscription debit via UPI AutoPay',
    sender: 'VM-HDFCBK',
    body: 'Rs.199 debited from A/c **4102 to Google Play via UPI AutoPay on 2026-11-21.',
    expectedType: 'debit',
    expectedAmount: 199,
    expectedDate: '2026-11-21',
    expectedMerchantId: 'google-play',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Google One storage debit with SMS timestamp fallback',
    sender: 'CP-GPAY',
    body: 'Paid ₹130 to Google One via Google Pay AutoPay.',
    timestamp: '2026-11-18T10:15:00Z',
    expectedType: 'debit',
    expectedAmount: 130,
    expectedDate: '2026-11-18',
    expectedMerchantId: 'google-one',
    expectedRail: 'upi_autopay',
    expectedBank: 'Google Pay',
  },
  {
    name: 'Amazon Prime debit via card SI',
    sender: 'AX-ICICIB',
    body: 'INR 1,499.00 spent on ICICI Bank Card XX9014 on 03-Oct-2026 at AMAZON PRIME via SI.',
    expectedType: 'debit',
    expectedAmount: 1499,
    expectedDate: '2026-10-03',
    expectedMerchantId: 'amazon-prime',
    expectedRail: 'card_si',
  },
  {
    name: 'ZEE5 debit via PhonePe AutoPay',
    sender: 'VD-PHONEP',
    body: '₹299.00 paid to ZEE5 using PhonePe AutoPay on 17 Nov 2026.',
    expectedType: 'debit',
    expectedAmount: 299,
    expectedDate: '2026-11-17',
    expectedMerchantId: 'zee5',
    expectedRail: 'upi_autopay',
    expectedBank: 'PhonePe',
  },
  {
    name: 'SonyLIV debit (Culver Max alias)',
    sender: 'VM-HDFCBK',
    body: 'Rs.299.00 debited from A/c XX4102 towards Culver Max via UPI AutoPay on 09-10-26.',
    expectedType: 'debit',
    expectedAmount: 299,
    expectedDate: '2026-10-09',
    expectedMerchantId: 'sonyliv',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Bajaj Finserv EMI via ECS',
    sender: 'JD-SBIUPI',
    body: 'A/c X5192 debited by Rs.4,850.00 on 02-12-26 towards Bajaj Finserv via ECS debit.',
    expectedType: 'debit',
    expectedAmount: 4850,
    expectedDate: '2026-12-02',
    expectedMerchantId: 'bajaj-finserv-emi',
    expectedRail: 'nach',
  },
  {
    name: 'LIC premium debit via NACH',
    sender: 'VM-HDFCBK',
    body: 'Rs.12,400 deducted from HDFC Bank A/c XX4102 towards LIC of India via NACH on 22-08-26.',
    expectedType: 'debit',
    expectedAmount: 12400,
    expectedDate: '2026-08-22',
    expectedMerchantId: 'lic-india',
    expectedRail: 'nach',
  },
  {
    name: 'ACT Fibernet utility auto-debit',
    sender: 'VK-AXISBK',
    body: 'INR 1,178.82 debited from Axis Bank A/c XX2094 on 06-11-26 towards ACT Fibernet via UPI AutoPay.',
    expectedType: 'debit',
    expectedAmount: 1178.82,
    expectedDate: '2026-11-06',
    expectedMerchantId: 'act-fibernet',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'ChatGPT Plus international card debit',
    sender: 'VM-HDFCBK',
    body: 'Rs.1,999.00 spent on HDFC Bank Credit Card XX4821 at OPENAI on 11-11-26.',
    expectedType: 'debit',
    expectedAmount: 1999,
    expectedDate: '2026-11-11',
    expectedMerchantId: 'chatgpt-plus',
    expectedRail: 'card_si',
  },
  {
    name: 'Unknown merchant debit fallback extraction',
    sender: 'VM-HDFCBK',
    body: 'Rs.499.00 debited from A/c XX4102 towards Substack Reader on 15-11-26 via UPI AutoPay.',
    expectedType: 'debit',
    expectedAmount: 499,
    expectedDate: '2026-11-15',
    expectedMerchantId: 'substack-reader',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Unknown rail plain debit without UPI/Card/NACH keyword',
    sender: 'AD-KOTAKB',
    body: 'Rs.799.00 debited from A/c X8821 towards Cult.fit on 01-11-26.',
    expectedType: 'debit',
    expectedAmount: 799,
    expectedDate: '2026-11-01',
    expectedMerchantId: 'cult-fit',
    expectedRail: 'unknown',
  },
  {
    name: 'One-off Swiggy UPI debit parses as debit (detector filters non-recurring)',
    sender: 'JD-SBIUPI',
    body: 'Rs.385.00 debited from A/c X5192 to Swiggy Food on 02-12-26 via UPI Ref 9182730.',
    expectedType: 'debit',
    expectedAmount: 385,
    expectedDate: '2026-12-02',
    expectedMerchantId: 'swiggy-food',
    expectedRail: 'unknown',
  },

  // --- MANDATE CREATED (12 fixtures) ---
  {
    name: 'UPI AutoPay mandate created for ZEE5',
    sender: 'JD-SBIUPI',
    body: 'UPI AutoPay mandate approved for ZEE5 for Rs.299.00 monthly on SBI A/c X5192 on 17-11-26.',
    expectedType: 'mandate_created',
    expectedAmount: 299,
    expectedDate: '2026-11-17',
    expectedMerchantId: 'zee5',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'NACH e-Mandate registered for HDFC ERGO',
    sender: 'VM-HDFCBK',
    body: 'NACH e-Mandate registered on HDFC Bank A/c XX4102 for HDFC ERGO up to Rs.18,450.00 yearly on 01-10-26.',
    expectedType: 'mandate_created',
    expectedAmount: 18450,
    expectedDate: '2026-10-01',
    expectedMerchantId: 'hdfc-ergo',
    expectedRail: 'nach',
  },
  {
    name: 'Standing Instruction created for Netflix on card',
    sender: 'AX-ICICIB',
    body: 'Standing Instruction has been activated on ICICI Bank Credit Card XX9014 for Netflix up to INR 649.00 on 03-03-26.',
    expectedType: 'mandate_created',
    expectedAmount: 649,
    expectedDate: '2026-03-03',
    expectedMerchantId: 'netflix',
    expectedRail: 'card_si',
  },
  {
    name: 'Paytm UPI AutoPay setup for Spotify',
    sender: 'BZ-PAYTMB',
    body: 'You have successfully set up Paytm AutoPay for Spotify up to ₹139.00 on 10 Oct 2026.',
    expectedType: 'mandate_created',
    expectedAmount: 139,
    expectedDate: '2026-10-10',
    expectedMerchantId: 'spotify',
    expectedRail: 'upi_autopay',
    expectedBank: 'Paytm',
  },
  {
    name: 'Groww SIP e-Mandate created',
    sender: 'VM-HDFCBK',
    body: 'Your e-Mandate for Groww Mutual Fund up to Rs.5,000.00 is confirmed on 01-06-26.',
    expectedType: 'mandate_created',
    expectedAmount: 5000,
    expectedDate: '2026-06-01',
    expectedMerchantId: 'groww-sip',
    expectedRail: 'nach',
  },
  {
    name: 'Amazon Prime UPI mandate created',
    sender: 'VK-AXISBK',
    body: 'Axis Bank: UPI mandate created for Amazon Prime up to Rs.1,499 on 14-09-26.',
    expectedType: 'mandate_created',
    expectedAmount: 1499,
    expectedDate: '2026-09-14',
    expectedMerchantId: 'amazon-prime',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Airtel AutoPay enabled on PhonePe',
    sender: 'VD-PHONEP',
    body: 'PhonePe AutoPay enabled for Airtel Postpaid up to Rs.1,500 on 05-08-26.',
    expectedType: 'mandate_created',
    expectedAmount: 1500,
    expectedDate: '2026-08-05',
    expectedMerchantId: 'airtel',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Parag Parikh MF NACH mandate approved',
    sender: 'VM-HDFCBK',
    body: 'NACH mandate approved for Parag Parikh MF for Rs.10,000 on 11-07-26.',
    expectedType: 'mandate_created',
    expectedAmount: 10000,
    expectedDate: '2026-07-11',
    expectedMerchantId: 'ppfas-mf',
    expectedRail: 'nach',
  },
  {
    name: 'Google Play UPI AutoPay activated',
    sender: 'CP-GPAY',
    body: 'GPay AutoPay activated for Google Play up to ₹500 on 20-11-26.',
    expectedType: 'mandate_created',
    expectedAmount: 500,
    expectedDate: '2026-11-20',
    expectedMerchantId: 'google-play',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'YouTube Premium mandate setup via BHIM',
    sender: 'JD-SBIUPI',
    body: 'BHIM AutoPay mandate registered for YouTube Premium of INR 149.00 on 02-05-26.',
    expectedType: 'mandate_created',
    expectedAmount: 149,
    expectedDate: '2026-05-02',
    expectedMerchantId: 'youtube-premium',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Microsoft 365 card SI established',
    sender: 'AX-ICICIB',
    body: 'Card SI registered on ICICI Card XX9014 for Microsoft 365 up to Rs.6,199 on 15-04-26.',
    expectedType: 'mandate_created',
    expectedAmount: 6199,
    expectedDate: '2026-04-15',
    expectedMerchantId: 'microsoft-365',
    expectedRail: 'card_si',
  },
  {
    name: 'Unknown merchant UPI AutoPay mandate created',
    sender: 'VM-HDFCBK',
    body: 'UPI AutoPay mandate created for Notion Labs up to Rs.850.00 on 19-11-26.',
    expectedType: 'mandate_created',
    expectedAmount: 850,
    expectedDate: '2026-11-19',
    expectedMerchantId: 'notion-labs',
    expectedRail: 'upi_autopay',
  },

  // --- PRE-DEBIT NOTIFICATIONS (12 fixtures) ---
  {
    name: 'HDFC Card SI pre-debit alert Netflix',
    sender: 'VM-HDFCBK',
    body: 'Pre-debit alert: Rs.649.00 will be auto-debited from your HDFC Bank Card XX4821 on 07-Dec-26 towards Netflix Standing Instruction.',
    timestamp: '2026-12-05',
    expectedType: 'pre_debit',
    expectedAmount: 649,
    expectedDate: '2026-12-07',
    expectedMerchantId: 'netflix',
    expectedRail: 'card_si',
  },
  {
    name: 'ICICI UPI AutoPay upcoming debit Spotify',
    sender: 'AX-ICICIB',
    body: 'Reminder: Your Spotify India UPI AutoPay mandate of Rs.139.00 is scheduled for auto-debit on 14-Dec-26.',
    timestamp: '2026-12-12',
    expectedType: 'pre_debit',
    expectedAmount: 139,
    expectedDate: '2026-12-14',
    expectedMerchantId: 'spotify',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'SBI pre-debit intimation YouTube Premium',
    sender: 'JD-SBIUPI',
    body: 'Pre-debit notification: INR 149.00 will be debited from SBI A/c X5192 on 10/12/2026 for YouTube Premium UPI AutoPay.',
    expectedType: 'pre_debit',
    expectedAmount: 149,
    expectedDate: '2026-12-10',
    expectedMerchantId: 'youtube-premium',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Axis NACH upcoming SIP Groww',
    sender: 'VK-AXISBK',
    body: 'Upcoming auto-debit of Rs.5,000.00 towards Groww SIP via NACH on 09 Dec. Keep sufficient balance.',
    timestamp: '2026-12-05',
    expectedType: 'pre_debit',
    expectedAmount: 5000,
    expectedDate: '2026-12-09',
    expectedMerchantId: 'groww-sip',
    expectedRail: 'nach',
  },
  {
    name: 'HDFC Bank Loan EMI pre-debit notification',
    sender: 'VM-HDFCBK',
    body: 'Dear Customer, Rs.14,250.00 is due for auto-debit on 05-Jan-27 towards HDFC Bank Loan EMI via NACH.',
    expectedType: 'pre_debit',
    expectedAmount: 14250,
    expectedDate: '2027-01-05',
    expectedMerchantId: 'hdfc-loan-emi',
    expectedRail: 'nach',
  },
  {
    name: 'Year rollover DD Mon pre-debit (Dec SMS scheduling Jan debit)',
    sender: 'VM-HDFCBK',
    body: 'Pre-debit alert: ₹649 will be auto-debited on 02 Jan towards Netflix Standing Instruction.',
    timestamp: '2026-12-30',
    expectedType: 'pre_debit',
    expectedAmount: 649,
    expectedDate: '2027-01-02',
    expectedMerchantId: 'netflix',
    expectedRail: 'card_si',
  },
  {
    name: 'Airtel Postpaid scheduled auto-debit',
    sender: 'AD-KOTAKB',
    body: 'Kotak Bank: Rs.943.00 scheduled to be debited on 19-12-26 for Bharti Airtel UPI AutoPay.',
    expectedType: 'pre_debit',
    expectedAmount: 943,
    expectedDate: '2026-12-19',
    expectedMerchantId: 'airtel',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Apple Services Card SI pre-debit',
    sender: 'AX-ICICIB',
    body: 'ICICI Card XX9014: INR 195.00 set for auto-debit on 12-Dec-26 at APPLE.COM/BILL Standing Instruction.',
    expectedType: 'pre_debit',
    expectedAmount: 195,
    expectedDate: '2026-12-12',
    expectedMerchantId: 'apple-subscriptions',
    expectedRail: 'card_si',
  },
  {
    name: 'JioHotstar yearly pre-debit notification',
    sender: 'VK-AXISBK',
    body: 'Pre-debit intimation: Rs.1,499.00 will be auto-debited on 05-Sep-27 for JioHotstar via UPI AutoPay.',
    expectedType: 'pre_debit',
    expectedAmount: 1499,
    expectedDate: '2027-09-05',
    expectedMerchantId: 'jiohotstar',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Star Health insurance NACH upcoming debit',
    sender: 'VM-HDFCBK',
    body: 'Upcoming NACH mandate debit of Rs.22,500.00 for Star Health Insurance on 20-12-26.',
    expectedType: 'pre_debit',
    expectedAmount: 22500,
    expectedDate: '2026-12-20',
    expectedMerchantId: 'star-health',
    expectedRail: 'nach',
  },
  {
    name: 'Google One pre-debit alert',
    sender: 'CP-GPAY',
    body: 'Upcoming UPI AutoPay payment of ₹130 to Google One on 18 Dec.',
    timestamp: '2026-12-16',
    expectedType: 'pre_debit',
    expectedAmount: 130,
    expectedDate: '2026-12-18',
    expectedMerchantId: 'google-one',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Zerodha Coin SIP pre-debit reminder',
    sender: 'VK-AXISBK',
    body: 'Reminder: NACH auto-debit of Rs.3,000.00 towards Zerodha Coin is scheduled on 21-12-26.',
    expectedType: 'pre_debit',
    expectedAmount: 3000,
    expectedDate: '2026-12-21',
    expectedMerchantId: 'zerodha-coin',
    expectedRail: 'nach',
  },

  // --- MANDATE REVOKED / PAUSED (8 fixtures) ---
  {
    name: 'ICICI UPI AutoPay revoked for SonyLIV',
    sender: 'AX-ICICIB',
    body: 'Your UPI AutoPay mandate for SonyLIV on ICICI Bank A/c XX7319 has been revoked on 20-11-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-11-20',
    expectedMerchantId: 'sonyliv',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'HDFC Card SI cancelled for Netflix',
    sender: 'VM-HDFCBK',
    body: 'Standing Instruction for Netflix on HDFC Credit Card XX4821 has been cancelled on 01-12-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-12-01',
    expectedMerchantId: 'netflix',
    expectedRail: 'card_si',
  },
  {
    name: 'PhonePe AutoPay paused for ZEE5',
    sender: 'VD-PHONEP',
    body: 'Your PhonePe AutoPay mandate for ZEE5 has been paused as requested on 15-11-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-11-15',
    expectedMerchantId: 'zee5',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Groww SIP stopped via NACH',
    sender: 'VM-HDFCBK',
    body: 'Your NACH e-Mandate for Groww Mutual Fund has been deactivated on 28-11-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-11-28',
    expectedMerchantId: 'groww-sip',
    expectedRail: 'nach',
  },
  {
    name: 'Spotify subscription cancelled',
    sender: 'CP-GPAY',
    body: 'Cancelled UPI AutoPay mandate for Spotify India on 19-10-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-10-19',
    expectedMerchantId: 'spotify',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Amazon Prime mandate suspended',
    sender: 'VK-AXISBK',
    body: 'Axis Bank: Your UPI mandate for Amazon Prime is suspended on 04-11-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-11-04',
    expectedMerchantId: 'amazon-prime',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'LinkedIn Premium SI terminated',
    sender: 'AX-ICICIB',
    body: 'Standing Instruction for LinkedIn Premium on ICICI Card XX9014 terminated on 08-11-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-11-08',
    expectedMerchantId: 'linkedin-premium',
    expectedRail: 'card_si',
  },
  {
    name: 'Adobe Creative Cloud autopay disabled',
    sender: 'VM-HDFCBK',
    body: 'AutoPay for Adobe.com has been disabled on your HDFC Card XX4821 on 22-11-26.',
    expectedType: 'mandate_revoked',
    expectedDate: '2026-11-22',
    expectedMerchantId: 'adobe-cc',
    expectedRail: 'card_si',
  },

  // --- FAILED DEBITS (8 fixtures) ---
  {
    name: 'HDFC NACH SIP failed due to insufficient balance',
    sender: 'VM-HDFCBK',
    body: 'Auto-debit of Rs.5,000.00 towards Groww Mutual Fund via NACH failed on 05-11-26 due to insufficient funds.',
    expectedType: 'failed_debit',
    expectedAmount: 5000,
    expectedDate: '2026-11-05',
    expectedMerchantId: 'groww-sip',
    expectedRail: 'nach',
  },
  {
    name: 'ICICI Card SI declined for Netflix',
    sender: 'AX-ICICIB',
    body: 'Standing Instruction txn of INR 649.00 at Netflix on ICICI Card XX9014 was declined on 07-11-26.',
    expectedType: 'failed_debit',
    expectedAmount: 649,
    expectedDate: '2026-11-07',
    expectedMerchantId: 'netflix',
    expectedRail: 'card_si',
  },
  {
    name: 'SBI UPI AutoPay unsuccessful for Spotify',
    sender: 'JD-SBIUPI',
    body: 'UPI AutoPay debit of Rs.139.00 for Spotify India was unsuccessful on 14-11-26.',
    expectedType: 'failed_debit',
    expectedAmount: 139,
    expectedDate: '2026-11-14',
    expectedMerchantId: 'spotify',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'Axis NACH EMI bounced',
    sender: 'VK-AXISBK',
    body: 'Your NACH EMI debit of Rs.14,250.00 towards HDFC Bank Loan bounced on 05-10-26 due to insufficient balance.',
    expectedType: 'failed_debit',
    expectedAmount: 14250,
    expectedDate: '2026-10-05',
    expectedMerchantId: 'hdfc-loan-emi',
    expectedRail: 'nach',
  },
  {
    name: 'Kotak UPI AutoPay could not be processed',
    sender: 'AD-KOTAKB',
    body: 'AutoPay of Rs.943.00 for Airtel Postpaid could not be processed on 19-10-26.',
    expectedType: 'failed_debit',
    expectedAmount: 943,
    expectedDate: '2026-10-19',
    expectedMerchantId: 'airtel',
    expectedRail: 'unknown',
  },
  {
    name: 'Google One UPI AutoPay rejected',
    sender: 'CP-GPAY',
    body: 'GPay AutoPay payment of ₹130 to Google One was rejected on 18-11-26.',
    expectedType: 'failed_debit',
    expectedAmount: 130,
    expectedDate: '2026-11-18',
    expectedMerchantId: 'google-one',
    expectedRail: 'upi_autopay',
  },
  {
    name: 'ECS debit dishonoured for Bajaj Finserv',
    sender: 'JD-SBIUPI',
    body: 'ECS debit of Rs.4,850.00 for Bajaj Finserv dishonoured on 02-11-26.',
    expectedType: 'failed_debit',
    expectedAmount: 4850,
    expectedDate: '2026-11-02',
    expectedMerchantId: 'bajaj-finserv-emi',
    expectedRail: 'nach',
  },
  {
    name: 'YouTube Premium mandate debit returned unpaid',
    sender: 'VM-HDFCBK',
    body: 'Your UPI AutoPay mandate debit of INR 149.00 for YouTube Premium returned unpaid on 02-10-26.',
    expectedType: 'failed_debit',
    expectedAmount: 149,
    expectedDate: '2026-10-02',
    expectedMerchantId: 'youtube-premium',
    expectedRail: 'upi_autopay',
  },

  // --- NOISE / IRRELEVANT (22 fixtures: OTPs, promos, credits, refunds, balances, statements) ---
  {
    name: 'OTP mentioning Netflix & Rs.649 must be irrelevant',
    sender: 'VM-HDFCBK',
    body: '482910 is your OTP for transaction of Rs.649.00 at Netflix on HDFC Bank Card XX4821. Do not share.',
    expectedType: 'irrelevant',
  },
  {
    name: 'OTP for Spotify UPI AutoPay verification',
    sender: 'AX-ICICIB',
    body: '382911 is your OTP for Spotify UPI AutoPay verification. Valid for 3 minutes.',
    expectedType: 'irrelevant',
  },
  {
    name: 'One Time Password for Flipkart',
    sender: 'AX-ICICIB',
    body: 'Your One Time Password for ICICI Bank Card XX9014 purchase of INR 3,499 at Flipkart is 774120.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Verification code for beneficiary',
    sender: 'VK-AXISBK',
    body: 'Axis Bank: 319844 is the verification code for adding a new beneficiary.',
    expectedType: 'irrelevant',
  },
  {
    name: 'MPIN security warning',
    sender: 'JD-SBIUPI',
    body: 'Never share your MPIN or CVV with anyone. SBI never calls for card details.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Salary credit',
    sender: 'VM-HDFCBK',
    body: 'HDFC Bank: Rs.1,15,000.00 has been credited to your A/c XX4102 on 01-12-26 towards Monthly Salary.',
    expectedType: 'irrelevant',
  },
  {
    name: 'UPI money received',
    sender: 'JD-SBIUPI',
    body: 'Dear customer, you have received Rs.2,500.00 in your SBI A/c X5192 from Rahul Sharma via UPI.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Cashback credited',
    sender: 'VM-HDFCBK',
    body: 'Cashback of Rs.150.00 credited to your HDFC Bank A/c XX4102 on 15-11-26.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Refund from Netflix retains merchant/amount metadata while marked irrelevant',
    sender: 'VM-HDFCBK',
    body: 'Refund of Rs.649.00 from Netflix credited to HDFC Bank Card XX4821 on 08-12-26.',
    expectedType: 'irrelevant',
    expectedAmount: 649,
    expectedMerchantId: 'netflix',
  },
  {
    name: 'Transaction reversal from Spotify',
    sender: 'AX-ICICIB',
    body: 'Transaction reversal of Rs.139.00 for Spotify India processed on 16-11-26.',
    expectedType: 'irrelevant',
    expectedAmount: 139,
    expectedMerchantId: 'spotify',
  },
  {
    name: 'Pre-approved loan promo',
    sender: 'AD-PROMOS',
    body: 'Congratulations! You have a pre-approved Personal Loan of Rs.5,00,000 at 10.5% p.a. Apply now! T&C apply.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Dining cashback promo',
    sender: 'AD-HDFCBK',
    body: 'Hurry! Get flat 20% off up to Rs.1,000 on dining with your HDFC Credit Card. Use code DINE20.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Card upgrade promo',
    sender: 'AD-ICICIB',
    body: 'Exclusive offer: Upgrade your card to Sapphiro with zero joining fee! Avail now.',
    expectedType: 'irrelevant',
  },
  {
    name: 'UPI cashback offer promo',
    sender: 'AD-PAYTMB',
    body: 'Limited period cashback offer! Pay bills via UPI and win up to Rs.500 cashback.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Bonus points promo',
    sender: 'AD-AXISBK',
    body: 'Unlock rewards! Spend Rs.10,000 this month on Axis Card to earn 2,500 bonus points.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Pure balance alert',
    sender: 'VM-HDFCBK',
    body: 'Dear Customer, Available Balance in your HDFC Bank A/c XX4102 as on 05-Dec-26 is Rs.84,320.45.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Closing balance SMS',
    sender: 'JD-SBIUPI',
    body: 'Your SBI A/c X5192 closing balance is INR 42,100.00 as on 01-12-26.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Credit card statement summary',
    sender: 'AX-ICICIB',
    body: 'ICICI Bank Credit Card XX9014 Statement generated for 05 Dec. Total Amount Due Rs.24,680.00. Min Amount Due Rs.1,234.00.',
    expectedType: 'irrelevant',
  },
  {
    name: 'E-statement generated email alert',
    sender: 'VM-HDFCBK',
    body: 'Your HDFC Bank Credit Card e-statement is generated for Nov 2026.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Delivery notification noise',
    sender: 'AM-AMAZIN',
    body: 'Your Amazon package will be delivered today by 8 PM. Track at amzn.in/track.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Debit word with no amount must be irrelevant',
    sender: 'VM-HDFCBK',
    body: 'Enable international debit transactions on your HDFC Bank card anytime via NetBanking.',
    expectedType: 'irrelevant',
  },
  {
    name: 'Deposit alert noise',
    sender: 'VK-AXISBK',
    body: 'INR 15,000.00 deposited in your Axis Bank A/c XX2094 via NEFT on 20-11-26.',
    expectedType: 'irrelevant',
  },
];

describe('rules-based SMS parser (84 fixtures)', () => {
  it('has at least 80 fixture messages', () => {
    expect(FIXTURES.length).toBeGreaterThanOrEqual(80);
  });

  for (const fixture of FIXTURES) {
    it(fixture.name, () => {
      const parsed = parseMessage({
        id: fixture.name,
        source: 'paste',
        sender: fixture.sender,
        body: fixture.body,
        timestamp: fixture.timestamp,
      });

      expect(parsed.messageType).toBe(fixture.expectedType);
      if (fixture.expectedAmount !== undefined) {
        expect(parsed.amount).toBe(fixture.expectedAmount);
      }
      if (fixture.expectedDate !== undefined) {
        expect(parsed.date).toBe(fixture.expectedDate);
      }
      if (fixture.expectedMerchantId !== undefined) {
        expect(parsed.merchantId).toBe(fixture.expectedMerchantId);
      }
      if (fixture.expectedRail !== undefined) {
        expect(parsed.rail).toBe(fixture.expectedRail);
      }
      if (fixture.expectedBank !== undefined) {
        expect(parsed.bank).toBe(fixture.expectedBank);
      }
    });
  }
});

describe('parser helper utilities', () => {
  it('extractAmount ignores Avl Bal and Credit Limit amounts', () => {
    expect(extractAmount('Avl Bal Rs. 45,230.00. Total Limit Rs. 2,00,000.')).toBeNull();
    expect(extractAmount('Spent ₹1,23,456.75 on Card. Avl Limit ₹5,00,000')).toBe(123456.75);
    expect(extractAmount('INR 149/- paid')).toBe(149);
  });

  it('extractDate handles Jan SMS referencing Dec date rollover', () => {
    expect(extractDate('Debited on 29 Dec towards Netflix', '2027-01-02')).toBe('2026-12-29');
    expect(extractDate('No date here', '2026-11-05T12:00:00Z')).toBe('2026-11-05');
    expect(extractDate('Invalid date 31-02-26 here', '2026-03-01')).toBe('2026-03-01');
  });

  it('detectBank and detectRail return null/unknown when absent', () => {
    expect(detectBank('Random text with no bank')).toBeNull();
    expect(detectRail('Paid Rs.100 in cash')).toBe('unknown');
  });

  it('splitPastedMessages splits by blank lines and single-line SMS lists with sender prefixes', () => {
    const blankLineText = `VM-HDFCBK: Rs.649 debited at Netflix on 05-12-26.

AX-ICICIB: Rs.139 debited to Spotify via UPI AutoPay on 05-12-26.`;
    const res1 = splitPastedMessages(blankLineText);
    expect(res1).toHaveLength(2);
    expect(res1[0]?.sender).toBe('VM-HDFCBK');
    expect(res1[1]?.sender).toBe('AX-ICICIB');

    const singleLineText = `Rs.649 debited at Netflix on 05-12-26.
Rs.139 debited to Spotify via UPI AutoPay on 05-12-26.
Rs.149 debited to YouTube Premium via UPI AutoPay on 05-12-26.`;
    const res2 = splitPastedMessages(singleLineText);
    expect(res2).toHaveLength(3);
    expect(splitPastedMessages('   ')).toEqual([]);
  });

  it('generateSampleDataset produces ~150+ messages with realistic noise ratio and relative dates', () => {
    const dataset = generateSampleDataset('2026-12-05');
    expect(dataset.messages.length).toBeGreaterThanOrEqual(145);
    expect(dataset.messages.length).toBeLessThanOrEqual(180);

    const noiseCount = dataset.messages.filter((m) => !dataset.isRecurringMessage[m.id]).length;
    const noiseRatio = noiseCount / dataset.messages.length;
    expect(noiseRatio).toBeGreaterThan(0.5);
    expect(noiseRatio).toBeLessThan(0.7);
    expect(dataset.expectedActiveMerchants.length).toBe(12);
    expect(dataset.expectedRevokedMerchants).toEqual(['sonyliv']);
  });
});
