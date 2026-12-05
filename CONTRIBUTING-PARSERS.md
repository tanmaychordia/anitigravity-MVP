# Contributing Parsers & Merchants

Autopay Tracker uses a purely deterministic, data-driven rules engine in [`src/lib/parser/`](src/lib/parser/) so new Indian banks, SMS phrasings, and merchants can be added without modifying UI or detection code.

## 1. Adding a New Merchant

Edit [`src/lib/parser/merchants.ts`](src/lib/parser/merchants.ts) and append an entry to `MERCHANTS`:

```ts
{
  id: 'my-service',              // unique lowercase slug
  name: 'My Service',            // canonical display name
  aliases: [                     // longest / most specific aliases first
    'my service india',
    'myservice.in',
    'myservice',
  ],
  category: 'ott',               // ott | app_store | investment | insurance | loan_emi | utilities | other
  logoInitial: 'MS',             // 1–2 characters shown in avatar chip
  cancelGuideId: 'upi-autopay',  // matches a key in src/lib/guides/cancelGuides.ts
  defaultRail: 'upi_autopay',    // optional fallback when SMS omits the payment rail
}
```

**Alias tips:**
- Aliases are matched case-insensitively with non-alphanumeric word boundaries (`(?<![a-z0-9])...(?![a-z0-9])`), sorted longest-first.
- Avoid very short 2-letter aliases unless paired with a second word (e.g., use `'vi postpaid'` instead of `'vi'`).

## 2. Adding a New Bank or Payment Rail Pattern

Edit [`src/lib/parser/patterns.ts`](src/lib/parser/patterns.ts):

- **Bank sender IDs / names:** Add an entry to `BANK_PATTERNS` matching the DLT sender code (e.g., `rblbnk` for `VM-RBLBNK`) and body name.
- **Message classification rules:** Add regexes to `MESSAGE_TYPE_PATTERNS` under the appropriate category (`mandateRevoked`, `failedDebit`, `preDebit`, `mandateCreated`, or `debit`).
  - Keep priority in mind: **Noise (OTP / Promo / Statement / Refund / Credit)** → **Revoked** → **Failed** → **Pre-debit** → **Mandate Created** → **Debit**.
  - Never allow an OTP message mentioning a merchant and amount (e.g., `"482910 is your OTP for Rs.649 at Netflix"`) to classify as a debit.
- **Payment rails:** Add explicit keywords to `RAIL_PATTERNS` (`upi_autopay`, `nach`, `card_si`).

## 3. Adding a Cancel / Pause Guide

Edit [`src/lib/guides/cancelGuides.ts`](src/lib/guides/cancelGuides.ts) and add an entry to `CANCEL_GUIDES`:

- Write 3–5 short numbered steps at a durable, high-level level (avoid brittle button names that change often).
- Link to the service's **official** help page (`https://...`).
- Set `lastChecked` to today's date (`YYYY-MM-DD`).

## 4. Testing Your Changes

1. Add at least 2 realistic fixture SMS to [`tests/unit/parser.test.ts`](tests/unit/parser.test.ts) (scrubbing any personal account numbers, card digits, or UTR references).
2. Run the full verification suite:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run eval
   ```
3. Ensure `npm test` passes with ≥ 90% coverage on `src/lib` and `npm run eval` keeps held-out F1 ≥ 0.90. Do **not** modify `scripts/heldout-dataset.ts` or tune rules specifically against it.
