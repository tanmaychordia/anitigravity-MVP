import { addDaysISO, addMonthsClamped, formatShortDate, parseISODate, todayISO } from '../format';
import type { RawMessage } from '../types';

export interface SampleDatasetLabelled {
  messages: RawMessage[];
  /** Merchant IDs that represent active or revoked genuine recurring payments */
  expectedRecurringMerchants: string[];
  /** Active recurring merchant IDs (excluding revoked) */
  expectedActiveMerchants: string[];
  /** Revoked/paused merchant IDs */
  expectedRevokedMerchants: string[];
  /** Ground truth per message ID: whether it belongs to a recurring payment */
  isRecurringMessage: Record<string, boolean>;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtDDMMYY(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y?.slice(2)}`;
}

function fmtDDMonYY(iso: string): string {
  const dt = parseISODate(iso);
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const mon = MONTH_SHORT[dt.getUTCMonth()] ?? 'Jan';
  const yy = String(dt.getUTCFullYear()).slice(2);
  return `${d}-${mon}-${yy}`;
}

function fmtSlashDMY(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Generate a realistic ~160-SMS Indian financial dataset ending on `referenceDateISO`
 * (defaults to today) so the demo never looks stale.
 */
export function generateSampleDataset(referenceDateISO: string = todayISO()): SampleDatasetLabelled {
  const messages: RawMessage[] = [];
  const isRecurringMessage: Record<string, boolean> = {};
  let seq = 1;

  const push = (
    sender: string,
    body: string,
    timestamp: string,
    recurring: boolean
  ): void => {
    const id = `sample-${String(seq++).padStart(3, '0')}`;
    messages.push({
      id,
      source: 'sample',
      sender,
      body,
      timestamp,
    });
    isRecurringMessage[id] = recurring;
  };

  // 1. Netflix — ₹649/mo, HDFC Credit Card SI, running 9 months, due in 2 days (with pre-debit alert today!)
  const netflixAnchor = addDaysISO(referenceDateISO, 2);
  const netflixAnchorDay = parseISODate(netflixAnchor).getUTCDate();
  for (let m = 9; m >= 1; m--) {
    const dt = addMonthsClamped(netflixAnchor, -m, netflixAnchorDay);
    const variant = m % 2 === 0 ? 'NETFLIX.COM' : 'Netflix Entertainment';
    push(
      'VM-HDFCBK',
      `Alert: Rs.649.00 debited from HDFC Bank Credit Card XX4821 at ${variant} on ${fmtDDMMYY(dt)} via Standing Instruction. Avl Limit Rs.1,42,350.`,
      dt,
      true
    );
  }
  push(
    'VM-HDFCBK',
    `Pre-debit alert: Rs.649.00 will be auto-debited from your HDFC Bank Card XX4821 on ${fmtDDMonYY(netflixAnchor)} towards Netflix Standing Instruction.`,
    referenceDateISO,
    true
  );

  // 2. Spotify — ₹119 -> ₹139 price hike 2 months ago, UPI AutoPay, 6 monthly debits
  const spotifyLatest = addDaysISO(referenceDateISO, -11);
  const spotifyDay = parseISODate(spotifyLatest).getUTCDate();
  for (let m = 5; m >= 0; m--) {
    const dt = addMonthsClamped(spotifyLatest, -m, spotifyDay);
    const amt = m <= 1 ? 139 : 119;
    push(
      'AX-ICICIB',
      `ICICI Bank Acct XX7319 debited for Rs.${amt}.00 on ${fmtDDMonYY(dt)}; UPI AutoPay to Spotify India. UPI Ref 43120984${m}12. Avl Bal Rs.68,420.50.`,
      dt,
      true
    );
  }

  // 3. YouTube Premium — ₹149/mo, UPI AutoPay, due in 5 days
  const ytNext = addDaysISO(referenceDateISO, 5);
  const ytDay = parseISODate(ytNext).getUTCDate();
  for (let m = 6; m >= 1; m--) {
    const dt = addMonthsClamped(ytNext, -m, ytDay);
    push(
      'JD-SBIUPI',
      `Dear UPI user A/C X5192 debited by INR 149.00 on date ${fmtSlashDMY(dt)} trf to YouTube Premium via UPI AutoPay Refno 509182${m}31.`,
      dt,
      true
    );
  }

  // 4. JioHotstar — ₹1,499/yr yearly plan, mandate created + 1 debit 3 months ago
  const hotstarDebit = addMonthsClamped(referenceDateISO, -3);
  const hotstarMandate = addDaysISO(hotstarDebit, -1);
  push(
    'VK-AXISBK',
    `UPI AutoPay mandate created for JioHotstar for up to Rs.1,499.00 yearly from Axis Bank A/c XX2094 on ${fmtDDMMYY(hotstarMandate)}.`,
    hotstarMandate,
    true
  );
  push(
    'VK-AXISBK',
    `INR 1,499.00 debited from Axis Bank A/c XX2094 on ${fmtDDMMYY(hotstarDebit)} towards JioHotstar UPI AutoPay annual renewal. Avl Bal INR 54,120.`,
    hotstarDebit,
    true
  );

  // 5. Google One — ₹130/mo, UPI AutoPay, 6 months
  const gOneLatest = addDaysISO(referenceDateISO, -17);
  const gOneDay = parseISODate(gOneLatest).getUTCDate();
  for (let m = 5; m >= 0; m--) {
    const dt = addMonthsClamped(gOneLatest, -m, gOneDay);
    push(
      'VM-HDFCBK',
      `Rs.130.00 debited from A/c **4102 to Google One via UPI AutoPay on ${fmtDDMMYY(dt)}. Not you? Call 18002586161.`,
      dt,
      true
    );
  }

  // 6. Apple Services (iCloud+) — ₹195/mo, Card SI, 5 months
  const appleLatest = addDaysISO(referenceDateISO, -24);
  const appleDay = parseISODate(appleLatest).getUTCDate();
  for (let m = 4; m >= 0; m--) {
    const dt = addMonthsClamped(appleLatest, -m, appleDay);
    push(
      'AX-ICICIB',
      `INR 195.00 spent on ICICI Bank Credit Card XX9014 on ${fmtDDMonYY(dt)} at APPLE.COM/BILL Standing Instruction. Avl Lmt INR 2,10,000.`,
      dt,
      true
    );
  }

  // 7. Groww Mutual Fund SIP — ₹5,000/mo, NACH e-Mandate, due in 4 days
  const growwNext = addDaysISO(referenceDateISO, 4);
  const growwDay = parseISODate(growwNext).getUTCDate();
  for (let m = 6; m >= 1; m--) {
    const dt = addMonthsClamped(growwNext, -m, growwDay);
    push(
      'VM-HDFCBK',
      `HDFC Bank: Rs.5,000.00 auto-debited from A/c XX4102 on ${fmtDDMonYY(dt)} towards Groww Mutual Fund via NACH e-Mandate. Bal Rs.1,12,450.`,
      dt,
      true
    );
  }

  // 8. Zerodha Coin SIP — ₹3,000/mo, NACH, 6 months
  const zerodhaLatest = addDaysISO(referenceDateISO, -14);
  const zerodhaDay = parseISODate(zerodhaLatest).getUTCDate();
  for (let m = 5; m >= 0; m--) {
    const dt = addMonthsClamped(zerodhaLatest, -m, zerodhaDay);
    push(
      'VK-AXISBK',
      `Rs 3,000.00 debited from Axis Bank A/c XX2094 on ${fmtSlashDMY(dt)}. Info: ACH/DR/Zerodha Coin SIP. Avl Bal Rs 72,300.`,
      dt,
      true
    );
  }

  // 9. HDFC ERGO Health Insurance — ₹18,450/yr yearly, NACH mandate + 1 debit 2 months ago
  const ergoDebit = addMonthsClamped(referenceDateISO, -2);
  const ergoMandate = addDaysISO(ergoDebit, -3);
  push(
    'VM-HDFCBK',
    `NACH e-Mandate registered on HDFC Bank A/c XX4102 for HDFC ERGO up to Rs.18,450.00 yearly on ${fmtDDMMYY(ergoMandate)}.`,
    ergoMandate,
    true
  );
  push(
    'VM-HDFCBK',
    `Rs.18,450.00 auto-debited from HDFC Bank A/c XX4102 on ${fmtDDMMYY(ergoDebit)} towards HDFC ERGO annual policy premium via NACH.`,
    ergoDebit,
    true
  );

  // 10. HDFC Bank Loan EMI — ₹14,250/mo, NACH, 6 months
  const emiLatest = addDaysISO(referenceDateISO, -8);
  const emiDay = parseISODate(emiLatest).getUTCDate();
  for (let m = 5; m >= 0; m--) {
    const dt = addMonthsClamped(emiLatest, -m, emiDay);
    push(
      'VM-HDFCBK',
      `Dear Customer, EMI of Rs.14,250.00 for HDFC Bank Loan has been auto-debited from A/c XX4102 on ${fmtDDMonYY(dt)} via NACH mandate.`,
      dt,
      true
    );
  }

  // 11. Airtel Postpaid — ₹943/mo, UPI AutoPay, 6 months
  const airtelLatest = addDaysISO(referenceDateISO, -19);
  const airtelDay = parseISODate(airtelLatest).getUTCDate();
  for (let m = 5; m >= 0; m--) {
    const dt = addMonthsClamped(airtelLatest, -m, airtelDay);
    push(
      'AD-KOTAKB',
      `Sent Rs.943.00 from Kotak Bank AC X8821 to Bharti Airtel via UPI AutoPay on ${fmtDDMMYY(dt)}. UPI Ref 618293${m}41.`,
      dt,
      true
    );
  }

  // 12. ZEE5 — UPI AutoPay mandate created & debited only once (18 days ago)
  const zeeDate = addDaysISO(referenceDateISO, -18);
  push(
    'JD-SBIUPI',
    `UPI AutoPay mandate approved for ZEE5 for Rs.299.00 monthly on SBI A/c X5192 on ${fmtDDMonYY(zeeDate)}.`,
    zeeDate,
    true
  );
  push(
    'JD-SBIUPI',
    `Rs.299.00 debited from SBI A/c X5192 on ${fmtDDMonYY(zeeDate)} to ZEE5 via UPI AutoPay. Ref 772910421.`,
    zeeDate,
    true
  );

  // 13. SonyLIV — paused/revoked mandate (3 older debits + revoked SMS 15 days ago)
  const sonyRevoked = addDaysISO(referenceDateISO, -15);
  for (let m = 4; m >= 2; m--) {
    const dt = addMonthsClamped(sonyRevoked, -m);
    push(
      'AX-ICICIB',
      `ICICI Bank Acct XX7319 debited for Rs.299.00 on ${fmtDDMonYY(dt)}; UPI AutoPay to SonyLIV. Ref 88123${m}90.`,
      dt,
      true
    );
  }
  push(
    'AX-ICICIB',
    `Your UPI AutoPay mandate for SonyLIV on ICICI Bank A/c XX7319 has been revoked on ${fmtDDMonYY(sonyRevoked)}. No further auto-debits will happen.`,
    sonyRevoked,
    true
  );

  // --- REALISTIC NOISE (~95 SMS, ~59% of total ~162 messages) ---

  // A. OTPs (including OTPs mentioning real subscription merchants & amounts!)
  const otpTemplates = [
    (d: string) => `482910 is your OTP for transaction of Rs.649.00 at Netflix on HDFC Bank Card XX4821 on ${fmtDDMMYY(d)}. Do not share with anyone.`,
    (d: string) => `Use OTP 910384 to authorize UPI payment of Rs.1,250.00 on Amazon.in (${fmtDDMonYY(d)}). Valid for 5 mins.`,
    (d: string) => `SBI OTP is 652019 for netbanking login on ${fmtSlashDMY(d)}. Never share your OTP or MPIN.`,
    (_d: string) => `Your One Time Password for ICICI Bank Card XX9014 purchase of INR 3,499 at Flipkart is 774120.`,
    (d: string) => `Axis Bank: 319844 is the verification code for adding a new beneficiary on ${formatShortDate(d)}.`,
    (_d: string) => `382911 is your OTP for Spotify UPI AutoPay verification. Valid for 3 minutes.`,
  ];
  for (let i = 0; i < 20; i++) {
    const dt = addDaysISO(referenceDateISO, -(i * 8 + 1));
    const senders = ['VM-HDFCBK', 'AX-ICICIB', 'JD-SBIUPI', 'VK-AXISBK', 'AD-KOTAKB'];
    const tpl = otpTemplates[i % otpTemplates.length]!;
    push(senders[i % senders.length]!, tpl(dt), dt, false);
  }

  // B. One-off UPI payments (restaurants, groceries, cabs, friends — non-recurring!)
  const oneOffMerchants: Array<[string, number]> = [
    ['Swiggy Food', 385],
    ['Zomato Order', 512],
    ['Uber Trip', 248],
    ['Blinkit Groceries', 614],
    ['Zepto Instant', 295],
    ['Blue Tokai Coffee', 340],
    ['Ramesh Kirana Store', 180],
    ['Rahul Sharma', 1200],
    ['Priya Nair', 750],
    ['DMart Ready', 1890],
    ['Apollo Pharmacy', 425],
    ['BookMyShow Tickets', 920],
    ['Rapido Auto', 115],
    ['BigBasket', 1340],
    ['Chai Point', 165],
    ['Indian Oil Petrol', 2100],
    ['Decathlon Sports', 2499],
    ['Croma Retail', 4599],
    ['Myntra Fashion', 1799],
    ['Urban Company', 899],
    ['Nykaa Store', 1150],
    ['IRCTC Rail', 1420],
    ['MakeMyTrip', 6840],
    ['Starbucks India', 475],
    ['Haldirams', 390],
    ['MedPlus Pharmacy', 310],
    ['Third Wave Coffee', 360],
    ['Licious Fresh', 640],
    ['Ananya Verma', 500],
    ['Vikram Joshi', 2500],
    ['Metro Card Recharge', 400],
    ['Fastag Recharge', 500],
    ['Amazon.in Shopping', 2399],
    ['Flipkart Order', 1599],
  ];
  for (let i = 0; i < oneOffMerchants.length; i++) {
    const [merchant, amount] = oneOffMerchants[i]!;
    const dt = addDaysISO(referenceDateISO, -(i * 5 + 2));
    const senders = ['JD-SBIUPI', 'VM-HDFCBK', 'AX-ICICIB', 'VK-AXISBK'];
    push(
      senders[i % senders.length]!,
      `Rs.${amount}.00 debited from A/c XX4102 to ${merchant} on ${fmtDDMMYY(dt)} via UPI Ref 918273${i}0. Avl Bal Rs.61,200.`,
      dt,
      false
    );
  }

  // C. Credits, salary, cashback & refunds
  for (let m = 5; m >= 0; m--) {
    const dt = addMonthsClamped(referenceDateISO, -m);
    push(
      'VM-HDFCBK',
      `HDFC Bank: Rs.1,15,000.00 has been credited to your A/c XX4102 on ${fmtDDMonYY(dt)} towards Monthly Salary. Avl Bal Rs.1,64,210.`,
      dt,
      false
    );
  }
  const refundDates = [addDaysISO(referenceDateISO, -22), addDaysISO(referenceDateISO, -64)];
  push(
    'AX-ICICIB',
    `Refund of Rs.1,599.00 from Flipkart Order credited to ICICI Bank Card XX9014 on ${fmtDDMMYY(refundDates[0]!)}.`,
    refundDates[0]!,
    false
  );
  push(
    'VM-HDFCBK',
    `Cashback of Rs.150.00 credited to your HDFC Bank A/c XX4102 on ${fmtDDMMYY(refundDates[1]!)}.`,
    refundDates[1]!,
    false
  );

  // D. Balance alerts & Credit Card statement summaries
  for (let i = 0; i < 12; i++) {
    const dt = addDaysISO(referenceDateISO, -(i * 14 + 3));
    if (i % 2 === 0) {
      push(
        'VM-HDFCBK',
        `Dear Customer, Available Balance in your HDFC Bank A/c XX4102 as on ${fmtDDMonYY(dt)} is Rs.84,320.45.`,
        dt,
        false
      );
    } else {
      push(
        'AX-ICICIB',
        `ICICI Bank Credit Card XX9014 Statement generated for ${formatShortDate(dt)}. Total Amount Due Rs.24,680.00. Min Amount Due Rs.1,234.00.`,
        dt,
        false
      );
    }
  }

  // E. Promotional / Spam offers
  const promos = [
    'Congratulations! You have a pre-approved Personal Loan of Rs.5,00,000 at 10.5% p.a. Apply now! T&C apply.',
    'Hurry! Get flat 20% off up to Rs.1,000 on dining with your HDFC Credit Card. Use code DINE20.',
    'Exclusive offer: Upgrade your card to Regalia Gold with zero joining fee! Avail now.',
    'Limited period cashback offer! Pay bills via UPI and win up to Rs.500 cashback.',
    'Get instant loan up to Rs.3,00,000 in 2 minutes. Zero paperwork. Apply now on Kotak app.',
    'Unlock rewards! Spend Rs.10,000 this month on Axis Card to earn 2,500 bonus points.',
  ];
  for (let i = 0; i < 18; i++) {
    const dt = addDaysISO(referenceDateISO, -(i * 9 + 4));
    push('AD-PROMOS', promos[i % promos.length]!, dt, false);
  }

  // Sort chronologically (oldest first) for realism
  messages.sort((a, b) => (a.timestamp ?? '').localeCompare(b.timestamp ?? ''));

  const expectedActiveMerchants = [
    'netflix',
    'spotify',
    'youtube-premium',
    'jiohotstar',
    'google-one',
    'apple-subscriptions',
    'groww-sip',
    'zerodha-coin',
    'hdfc-ergo',
    'hdfc-loan-emi',
    'airtel',
    'zee5',
  ];
  const expectedRevokedMerchants = ['sonyliv'];

  return {
    messages,
    expectedRecurringMerchants: [...expectedActiveMerchants, ...expectedRevokedMerchants],
    expectedActiveMerchants,
    expectedRevokedMerchants,
    isRecurringMessage,
  };
}
