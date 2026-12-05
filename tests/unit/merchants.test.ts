import { describe, expect, it } from 'vitest';
import {
  findMerchantByText,
  getMerchantById,
  MERCHANTS,
  normalizeUnknownMerchant,
} from '@/lib/parser/merchants';

describe('merchant dictionary and normalization', () => {
  it('resolves aliases case-insensitively and prefers longer specific matches', () => {
    expect(findMerchantByText('Debited at NETFLIX.COM')?.id).toBe('netflix');
    expect(findMerchantByText('Paid to Netflix Entertainment Services')?.id).toBe('netflix');
    expect(findMerchantByText('Novi Digital Entertainment renewal')?.id).toBe('jiohotstar');
    expect(findMerchantByText('APPLE.COM/BILL monthly')?.id).toBe('apple-subscriptions');
    expect(findMerchantByText('Amazon Prime membership')?.id).toBe('amazon-prime');
    expect(findMerchantByText('Nextbillion Technology SIP')?.id).toBe('groww-sip');
    expect(findMerchantByText('Google *Google One storage')?.id).toBe('google-one');
    expect(findMerchantByText('Google Play Movies')?.id).toBe('google-play');
  });

  it('respects word boundaries so short aliases do not false-match', () => {
    // "lic" should not match "public" or "click"
    expect(findMerchantByText('Public transport ticket click here')).toBeNull();
    expect(findMerchantByText('LIC of India premium')).not.toBeNull();
  });

  it('looks up merchants by id', () => {
    const netflix = getMerchantById('netflix');
    expect(netflix?.name).toBe('Netflix');
    expect(netflix?.category).toBe('ott');
    expect(getMerchantById('non-existent')).toBeUndefined();
    expect(MERCHANTS.length).toBeGreaterThanOrEqual(35);
  });

  it('normalizes unknown merchants and infers category hints', () => {
    const clean1 = normalizeUnknownMerchant('UPI/DR/ACME_CLOUD@okhdfcbank 9823412');
    expect(clean1.id).toBe('acme-cloud');
    expect(clean1.name).toBe('Acme Cloud');
    expect(clean1.logoInitial).toBe('AC');
    expect(clean1.category).toBe('other');

    expect(normalizeUnknownMerchant('Vanguard SIP MF').category).toBe('investment');
    expect(normalizeUnknownMerchant('Metro Home Loan EMI').category).toBe('loan_emi');
    expect(normalizeUnknownMerchant('Care Plus Health Insurance').category).toBe('insurance');
    expect(normalizeUnknownMerchant('Hathway Broadband Fiber').category).toBe('utilities');
    expect(normalizeUnknownMerchant('***12345***').name).toBe('Unknown Merchant');
  });
});
