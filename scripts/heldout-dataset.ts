import type { RawMessage } from '../src/lib/types';

export interface HeldOutDataset {
  referenceDateISO: string;
  messages: RawMessage[];
  /** Ground-truth recurring merchant IDs expected to be detected */
  expectedRecurringMerchants: string[];
  /** Ground-truth per-message label: true if message belongs to a genuine recurring payment */
  isRecurringMessage: Record<string, boolean>;
}

/**
 * Hand-written held-out test set of 48 realistic Indian bank & UPI SMS messages
 * written independently of the parser fixtures (new banks, varied phrasings, tricky distractors).
 * Do NOT tune parser rules directly on this set and still report it as held-out.
 */
export const HELDOUT_DATASET: HeldOutDataset = (() => {
  const messages: RawMessage[] = [];
  const isRecurringMessage: Record<string, boolean> = {};
  let idx = 1;

  const add = (
    sender: string,
    body: string,
    timestamp: string,
    recurring: boolean
  ) => {
    const id = `ho-${String(idx++).padStart(2, '0')}`;
    messages.push({ id, source: 'paste', sender, body, timestamp });
    isRecurringMessage[id] = recurring;
  };

  // --- GENUINE RECURRING SERIES (8 recurring merchants, 24 messages) ---

  // 1. Parag Parikh MF SIP — 4 monthly debits via Federal Bank NACH
  add('VM-FEDBNK', 'Federal Bank: A/c XX9912 debited by Rs.10,000.00 on 08-08-26 for Parag Parikh MF via NACH mandate.', '2026-08-08', true);
  add('VM-FEDBNK', 'Federal Bank: A/c XX9912 debited by Rs.10,000.00 on 08-09-26 for Parag Parikh MF via NACH mandate.', '2026-09-08', true);
  add('VM-FEDBNK', 'Federal Bank: A/c XX9912 debited by Rs.10,000.00 on 08-10-26 for Parag Parikh MF via NACH mandate.', '2026-10-08', true);
  add('VM-FEDBNK', 'Federal Bank: A/c XX9912 debited by Rs.10,000.00 on 09-11-26 for Parag Parikh MF via NACH mandate.', '2026-11-09', true);

  // 2. JioFiber — 4 monthly debits via Canara Bank UPI AutoPay (with price bump Rs.824 -> Rs.942)
  add('JD-CANBNK', 'Canara Bank A/c X4410 debited Rs.824.82 on 12/08/2026 towards JioFiber UPI AutoPay.', '2026-08-12', true);
  add('JD-CANBNK', 'Canara Bank A/c X4410 debited Rs.824.82 on 12/09/2026 towards JioFiber UPI AutoPay.', '2026-09-12', true);
  add('JD-CANBNK', 'Canara Bank A/c X4410 debited Rs.942.82 on 12/10/2026 towards JioFiber UPI AutoPay.', '2026-10-12', true);
  add('JD-CANBNK', 'Canara Bank A/c X4410 debited Rs.942.82 on 12/11/2026 towards JioFiber UPI AutoPay.', '2026-11-12', true);

  // 3. ChatGPT Plus — 3 monthly card debits on IndusInd Credit Card (even without "SI" keyword!)
  add('AX-INDUSB', 'INR 1,999.00 spent on IndusInd Bank Credit Card XX6123 at OpenAI on 20-Sep-26.', '2026-09-20', true);
  add('AX-INDUSB', 'INR 1,999.00 spent on IndusInd Bank Credit Card XX6123 at OpenAI on 20-Oct-26.', '2026-10-20', true);
  add('AX-INDUSB', 'INR 1,999.00 spent on IndusInd Bank Credit Card XX6123 at OpenAI on 20-Nov-26.', '2026-11-20', true);

  // 4. Bajaj Finserv EMI — 3 monthly ECS debits on Yes Bank
  add('VK-YESBNK', 'Yes Bank: Rs.6,420.00 auto-debited from A/c XX1104 on 02-Sep-26 towards Bajaj Finserv via ECS debit.', '2026-09-02', true);
  add('VK-YESBNK', 'Yes Bank: Rs.6,420.00 auto-debited from A/c XX1104 on 02-Oct-26 towards Bajaj Finserv via ECS debit.', '2026-10-02', true);
  add('VK-YESBNK', 'Yes Bank: Rs.6,420.00 auto-debited from A/c XX1104 on 02-Nov-26 towards Bajaj Finserv via ECS debit.', '2026-11-02', true);

  // 5. Star Health Insurance — yearly mandate + 1 debit
  add('VM-HDFCBK', 'Your NACH e-Mandate for Star Health Insurance up to Rs.24,600.00 yearly has been registered on 10-Oct-26.', '2026-10-10', true);
  add('VM-HDFCBK', 'Rs.24,600.00 debited from HDFC Bank A/c XX4102 on 12-Oct-26 towards Star Health annual renewal via NACH.', '2026-10-12', true);

  // 6. Amazon Prime — upcoming pre-debit notification + 1 older debit
  add('AX-ICICIB', 'Pre-debit alert: Rs.299.00 will be auto-debited on 07-Dec-26 for Amazon Prime UPI AutoPay.', '2026-12-05', true);
  add('AX-ICICIB', 'ICICI Bank A/c XX7319 debited Rs.299.00 on 07-Nov-26 to Amazon Prime via UPI AutoPay.', '2026-11-07', true);

  // 7. Tata Play — 3 monthly debits with 1 skipped cycle (Jul, Aug, Oct)
  add('AD-KOTAKB', 'Paid Rs.350.00 from Kotak A/c X8821 to Tata Play on 15-07-26.', '2026-07-15', true);
  add('AD-KOTAKB', 'Paid Rs.350.00 from Kotak A/c X8821 to Tata Play on 15-08-26.', '2026-08-15', true);
  add('AD-KOTAKB', 'Paid Rs.350.00 from Kotak A/c X8821 to Tata Play on 15-10-26.', '2026-10-15', true);

  // 8. LinkedIn Premium — 2 debits then revoked mandate
  add('TM-AMEXIN', 'INR 1,650.00 charged on American Express Card ending 1004 at LinkedIn Premium on 14-Sep-26.', '2026-09-14', true);
  add('TM-AMEXIN', 'INR 1,650.00 charged on American Express Card ending 1004 at LinkedIn Premium on 14-Oct-26.', '2026-10-14', true);
  add('TM-AMEXIN', 'Standing Instruction for LinkedIn Premium on Amex Card 1004 has been cancelled on 28-Oct-26.', '2026-10-28', true);

  // --- NOISE & TRICKY NON-RECURRING DISTRACTORS (24 messages) ---

  // Tricky 1: One-off purchase at a known subscription merchant (Audible) — must NOT become recurring!
  add('VM-HDFCBK', 'Rs.199.00 spent on HDFC Credit Card XX4821 at Audible India on 11-11-26.', '2026-11-11', false);

  // Tricky 2: Two Netflix debits where the second one was refunded — must NOT become recurring!
  add('AX-ICICIB', 'Rs.649.00 debited from ICICI Card XX9014 at Netflix on 03-10-26.', '2026-10-03', false);
  add('AX-ICICIB', 'Rs.649.00 debited from ICICI Card XX9014 at Netflix on 03-11-26.', '2026-11-03', false);
  add('AX-ICICIB', 'Refund of Rs.649.00 from Netflix credited to ICICI Card XX9014 on 06-11-26.', '2026-11-06', false);

  // Tricky 3: Two irregular Swiggy orders with wildly different amounts 30 days apart — must NOT become recurring!
  add('JD-SBIUPI', 'Rs.245.00 debited from SBI A/c X5192 to Swiggy Instamart on 04-10-26 via UPI.', '2026-10-04', false);
  add('JD-SBIUPI', 'Rs.1,340.00 debited from SBI A/c X5192 to Swiggy Instamart on 04-11-26 via UPI.', '2026-11-04', false);

  // Tricky 4: OTPs mentioning subscription merchants
  add('VM-HDFCBK', '512904 is your OTP for Rs.1,499.00 at JioHotstar on HDFC Card XX4821. Do not share.', '2026-11-22', false);
  add('AX-ICICIB', 'Use OTP 882103 to approve Spotify UPI AutoPay mandate of Rs.139.', '2026-11-18', false);
  add('JD-SBIUPI', 'One Time Password for SBI YONO login is 904112.', '2026-11-25', false);

  // One-off UPI payments
  add('JD-SBIUPI', 'Rs.480.00 debited from A/c X5192 to Zomato on 29-11-26 via UPI Ref 1192834.', '2026-11-29', false);
  add('VM-HDFCBK', 'Rs.1,850.00 debited from A/c XX4102 to Shell Petrol Pump on 24-11-26 via UPI.', '2026-11-24', false);
  add('VK-AXISBK', 'INR 320.00 debited from Axis A/c XX2094 to Uber India on 27-11-26 via UPI.', '2026-11-27', false);
  add('AD-KOTAKB', 'Sent Rs.4,500.00 from Kotak A/c X8821 to Rohan Kulkarni via UPI on 21-11-26.', '2026-11-21', false);
  add('VM-FEDBNK', 'Rs.910.00 paid to Blinkit Store via UPI on 01-12-26.', '2026-12-01', false);
  add('JD-CANBNK', 'INR 2,299.00 spent on Canara Card XX3310 at Decathlon on 19-11-26.', '2026-11-19', false);
  add('AX-INDUSB', 'Rs.620.00 debited to Blue Tokai Coffee on 30-11-26.', '2026-11-30', false);
  add('VK-YESBNK', 'Rs.1,150.00 paid to BookMyShow on 16-11-26.', '2026-11-16', false);

  // Credits, balance alerts, statements, promos
  add('VM-HDFCBK', 'HDFC Bank: Rs.95,000.00 credited to A/c XX4102 towards Salary on 30-11-26.', '2026-11-30', false);
  add('JD-SBIUPI', 'You have received INR 1,200.00 from Meera Iyer via UPI on 28-11-26.', '2026-11-28', false);
  add('VM-FEDBNK', 'Available balance in your Federal Bank A/c XX9912 as on 01-12-26 is Rs.1,14,200.00.', '2026-12-01', false);
  add('AX-ICICIB', 'ICICI Bank Credit Card XX9014 e-statement is generated. Total Amount Due Rs.18,450.00.', '2026-12-02', false);
  add('AD-PROMOS', 'Congratulations! Pre-approved Rs.4,00,000 personal loan on your HDFC account. Apply now!', '2026-11-26', false);
  add('AD-PROMOS', 'Hurry! Flat 15% off on Myntra using Axis Credit Card. Use code AXIS15. T&C apply.', '2026-11-23', false);
  add('AD-PROMOS', 'Exclusive offer: Zero joining fee on IndusInd Legend Card. Avail now.', '2026-11-14', false);

  return {
    referenceDateISO: '2026-12-05',
    messages,
    expectedRecurringMerchants: [
      'ppfas-mf',
      'jio-fiber',
      'chatgpt-plus',
      'bajaj-finserv-emi',
      'star-health',
      'amazon-prime',
      'tata-play',
      'linkedin-premium',
    ],
    isRecurringMessage,
  };
})();
