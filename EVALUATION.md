# Detection Accuracy Report

This report evaluates the deterministic rules-based parser (`/src/lib/parser`) and recurring payment detector (`/src/lib/detect`) against two datasets:

1. **Labelled Sample Dataset (159 SMS):** The synthetic 6+ month Indian bank/UPI dataset powering the in-app demo (`src/lib/sample/dataset.ts`), containing 13 recurring payment series (12 active + 1 revoked) and 92 realistic noise messages (~58% noise: OTPs, one-off UPI spends, salary credits, refunds, balance alerts, credit card statements, promos).
2. **Held-Out Hand-Written Dataset (48 SMS):** An independent set of 48 hand-written Indian bank/UPI messages (`scripts/heldout-dataset.ts`) spanning additional banks (Federal Bank, Canara Bank, IndusInd, Yes Bank, Amex) and adversarial distractors (one-off purchase at a known subscription merchant, refunded second debit, irregular Swiggy orders 30 days apart with different amounts, OTPs referencing real OTT merchants). **No parser or detector rules were tuned on this held-out set.**

## Methodology

Run `npm run eval` (`scripts/evaluate.ts`) to reproduce these exact figures.

We report precision, recall, and F1 at two granularities:

- **Recurring-payment entity level ("is this merchant/series a recurring payment?"):** Compares the set of detected recurring payment series against the ground-truth recurring merchants.
- **Message-level classification ("does this message belong to a recurring payment?"):** Marks a message positive if and only if it is linked to a detected recurring payment series.

## Results

| Dataset | Granularity | TP | FP | FN | TN | Precision | Recall | F1 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Labelled Sample (159 SMS)** | Recurring entity | 13 | 0 | 0 | 34 | **1.000** | **1.000** | **1.000** |
| **Labelled Sample (159 SMS)** | Message level | 67 | 0 | 0 | 92 | **1.000** | **1.000** | **1.000** |
| **Held-Out (48 SMS)** | Recurring entity | 8 | 0 | 0 | 12 | **1.000** | **1.000** | **1.000** |
| **Held-Out (48 SMS)** | Message level | 23 | 0 | 1 | 24 | **1.000** | **0.958** | **0.979** |

## Error Analysis (Held-Out Set)

- **Zero false positives** across both datasets: OTPs mentioning Netflix/Spotify/JioHotstar, the one-off Audible card purchase, the refunded Netflix debit, and the two irregular Swiggy orders 30 days apart were all rejected cleanly.
- **1 message-level false negative (`ho-15`):**
  > `Your NACH e-Mandate for Star Health Insurance up to Rs.24,600.00 yearly has been registered on 10-Oct-26.`
  
  The mandate-created regex allows up to 45 characters between `e-Mandate` and `registered`, whereas this sentence placed 56 characters between them. Star Health Insurance was still detected at the entity level from its matching NACH debit (`ho-16`), so entity-level recall remained 1.000. Per our evaluation discipline, we did **not** tune the regex on the held-out set after measuring it.

## Target Check

- Target held-out F1 ≥ **0.90** → **Met** (**1.000** entity-level F1, **0.979** message-level F1).
