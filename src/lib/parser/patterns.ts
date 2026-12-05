import type { PaymentRail } from '../types';

/**
 * Bank sender prefixes and body keywords used in Indian financial SMS.
 */
export const BANK_PATTERNS: Array<{ bank: string; pattern: RegExp }> = [
  { bank: 'HDFC Bank', pattern: /\b(?:hdfcbk|hdfc\s*bank|hdfc\s*card|hdfc\s*upi)\b/i },
  { bank: 'ICICI Bank', pattern: /\b(?:icicib|icici\s*bank|icici\s*card|icici\s*upi)\b/i },
  { bank: 'SBI', pattern: /\b(?:sbiupi|sbipsg|sbicrd|sbiinb|state\s*bank\s*of\s*india|sbi\s*(?:a\/c|card|bank|upi))\b/i },
  { bank: 'Axis Bank', pattern: /\b(?:axisbk|axis\s*bank|axis\s*card)\b/i },
  { bank: 'Kotak Mahindra Bank', pattern: /\b(?:kotakb|kotak\s*(?:bank|mahindra|card))\b/i },
  { bank: 'IDFC FIRST Bank', pattern: /\b(?:idfcfb|idfc\s*first)\b/i },
  { bank: 'Amex', pattern: /\b(?:amexin|american\s*express|amex\s*card)\b/i },
  { bank: 'IndusInd Bank', pattern: /\b(?:indusb|indusind)\b/i },
  { bank: 'Yes Bank', pattern: /\b(?:yesbnk|yes\s*bank)\b/i },
  { bank: 'Federal Bank', pattern: /\b(?:fedbnk|federal\s*bank)\b/i },
  { bank: 'Canara Bank', pattern: /\b(?:canbnk|canara\s*bank)\b/i },
  { bank: 'Paytm', pattern: /\b(?:paytmb|paytm\s*payments?\s*bank|paytm\s*upi)\b/i },
  { bank: 'PhonePe', pattern: /\b(?:phonep|phonepe)\b/i },
  { bank: 'Google Pay', pattern: /\b(?:gpay|google\s*pay)\b/i },
];

/**
 * Noise patterns filtered out before transaction classification.
 */
export const NOISE_PATTERNS = {
  otp: /\b(?:otp|one[\s-]?time\s*password|verification\s*code|secret\s*code|mpin|cvv)\b/i,
  promo:
    /\b(?:pre-?approved|congratulations!|cashback\s*offer|apply\s*now|flat\s*\d+%\s*off|up\s*to\s*\d+%\s*off|use\s*code|limited\s*period|hurry!|get\s*instant\s*loan|upgrade\s*your\s*card|exclusive\s*offer|avail\s*now|t&c\s*apply|unlock\s*rewards|zero\s*joining\s*fee|instant\s*personal\s*loan)\b/i,
  statementSummary:
    /\b(?:total\s*(?:amt|amount)\s*due|min(?:imum)?\s*(?:amt|amount)\s*due|credit\s*card\s*statement|e-?statement\s*(?:is\s*)?generated|bill\s*generated\s*for\s*card)\b/i,
  refund:
    /\b(?:refund(?:ed)?|reversal|reversed|chargeback)\b/i,
  credit:
    /\b(?:has\s*been\s*credited|is\s*credited|credited\s*(?:to|with|by|in)|salary\s*credited|received\s*(?:rs\.?|inr|₹)|deposited\s*(?:in|to|into)|cashback\s*(?:of\s*)?(?:rs\.?|inr|₹)?[\d,.]*\s*credited)\b/i,
  pureBalance:
    /\b(?:available\s*bal(?:ance)?|avl\.?\s*bal|current\s*bal(?:ance)?|closing\s*bal(?:ance)?|a\/c\s*bal(?:ance)?)\b/i,
};

/**
 * Message classification patterns checked in strict priority order.
 */
export const MESSAGE_TYPE_PATTERNS = {
  mandateRevoked: [
    /\b(?:mandate|autopay|auto-?pay|e-?mandate|standing\s*instruction|si|sip|subscription)\b[\s\S]{0,60}\b(?:revoked|cancelled|canceled|paused|suspended|deactivated|deleted|stopped|terminated|disabled)\b/i,
    /\b(?:revoked|cancelled|canceled|paused|suspended|deactivated|stopped|terminated)\b[\s\S]{0,40}\b(?:mandate|autopay|auto-?pay|e-?mandate|standing\s*instruction|si|sip|subscription)\b/i,
  ],
  failedDebit: [
    /\b(?:auto-?debit|debit|mandate|autopay|emi|sip|standing\s*instruction|payment|transaction|txn)\b[\s\S]{0,60}\b(?:failed|declined|unsuccessful|bounced|dishonou?red|returned\s*unpaid|rejected)\b/i,
    /\b(?:could\s*not\s*be\s*(?:debited|processed)|unable\s*to\s*(?:debit|process)|insufficient\s*(?:funds|balance)|failed\s*due\s*to)\b/i,
  ],
  preDebit: [
    /\b(?:will\s*be\s*(?:auto-?)?debited|scheduled\s*(?:for|to\s*be)\s*(?:auto-?)?debit(?:ed)?|upcoming\s+(?:(?:upi\s*auto-?pay|upi|nach|card|si|e-?mandate|standing\s*instruction)\s+)*(?:auto-?debit|debit|mandate|autopay|emi|sip|payment)|pre-?debit\s*(?:notification|alert|intimation|reminder)?|due\s*for\s*auto-?debit|set\s*for\s*auto-?debit)\b/i,
    /\b(?:reminder|intimation|notification)\b[\s\S]{0,50}\b(?:auto-?debit|autopay|mandate|standing\s*instruction|nach|e-?mandate)\b[\s\S]{0,50}\b(?:due|scheduled|on\s+\d)\b/i,
    /\b(?:is\s*due\s*on|scheduled\s*on)\b[\s\S]{0,40}\b(?:auto-?debit|autopay|mandate|nach|si|standing\s*instruction)\b/i,
  ],
  mandateCreated: [
    /\b(?:upi\s*)?(?:autopay|auto-?pay|mandate|e-?mandate|standing\s*instruction|nach\s*mandate|si)\b[\s\S]{0,45}\b(?:created|registered|approved|activated|enabled|set\s*up|setup|established|confirmed)\b/i,
    /\b(?:created|registered|approved|activated|enabled|set\s*up|setup)\b[\s\S]{0,35}\b(?:upi\s*)?(?:autopay|auto-?pay|mandate|e-?mandate|standing\s*instruction|nach\s*mandate)\b/i,
  ],
  debit: [
    /\b(?:auto-?debited|debited|deducted|charged|spent|paid|withdrawn)\b/i,
    /\b(?:sent\s*(?:rs\.?|inr|₹)|payment\s*of\s*(?:rs\.?|inr|₹)[\d,.]+\s*(?:to|for|at|towards)|txn\s*of\s*(?:rs\.?|inr|₹)|transaction\s*of\s*(?:rs\.?|inr|₹)|purchase\s*of\s*(?:rs\.?|inr|₹))\b/i,
    /\b(?:emi|sip)\s*(?:of\s*)?(?:rs\.?|inr|₹)[\d,.]+\s*(?:processed|completed|paid|debited|deducted)\b/i,
  ],
};

/**
 * Payment rail detection rules.
 */
export const RAIL_PATTERNS: Array<{ rail: PaymentRail; pattern: RegExp }> = [
  {
    rail: 'upi_autopay',
    pattern:
      /\b(?:upi\s*auto-?pay|upi-?autopay|upi\s*mandate|autopay\s*(?:via|on|through)\s*upi|(?:gpay|google\s*pay|phonepe|paytm|bhim)\s*(?:upi\s*)?auto-?pay|upi\s*recurring)\b/i,
  },
  {
    rail: 'nach',
    pattern:
      /\b(?:nach|e-?mandate|emandate|ecs\s*(?:debit|mandate|dr)|ach[\s/-]?(?:dr|debit|mandate)|national\s*automated\s*clearing)\b/i,
  },
  {
    rail: 'card_si',
    pattern:
      /\b(?:standing\s*instruction|sihub|via\s+si\b|si\s*(?:mandate|debit|txn|registration)|(?:credit|debit)\s*card|card\s*(?:ending|xx|\*\d|no\.?\s*x)|(?:hdfc|icici|axis|sbi|kotak|amex)(?:\s*bank)?\s*card)\b/i,
  },
];

/**
 * Regex patterns for extracting a fallback raw merchant name when dictionary matching misses.
 */
export const MERCHANT_EXTRACTION_PATTERNS: RegExp[] = [
  /\b(?:towards|merchant|payee|beneficiary|biller)\s*[:\-]?\s*([A-Za-z0-9][A-Za-z0-9 &.*'/_-]{1,42}?)(?=\s*(?:\bon\b|\bvia\b|\bfor\b|\bup\s*to\b|\bof\b|\bref\b|\butr\b|\bavl\b|\bbal\b|\bupi\s*ref|\bmandate\b|\bautopay\b|\bis\b|\bhas\b|\bwill\b|[.,;\n]|$))/i,
  /\bfor\s+(?:your\s+)?([A-Za-z0-9][A-Za-z0-9 &.*'/_-]{1,42}?)\s+(?:upi\s*)?(?:auto-?pay|mandate|subscription|sip|emi|standing\s*instruction|plan|si)\b/i,
  /\b(?:at|to)\s+([A-Za-z0-9][A-Za-z0-9 &.*'/_-]{1,42}?)(?=\s*(?:\bon\b|\bvia\b|\bfrom\b|\busing\b|\bup\s*to\b|\bref\b|\butr\b|\bavl\b|\bbal\b|\bupi\b|\bnot\s+you\b|[.,;\n]|$))/i,
  /\bInfo\s*:\s*(?:UPI|ACH|NACH|SI|ECS)[/-](?:DR[/-])?([A-Za-z0-9 &.*'_-]{2,42}?)(?=[/-]\d|[.,;\n]|$)/i,
  /\bfor\s+([A-Za-z0-9][A-Za-z0-9 &.*'/_-]{1,42}?)(?=\s*(?:\bon\b|\bvia\b|\bfrom\b|\bup\s*to\b|\bof\b|\bref\b|\bavl\b|\bbal\b|\bis\b|\bhas\b|[.,;\n]|$))/i,
];
