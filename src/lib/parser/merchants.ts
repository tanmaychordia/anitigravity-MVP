import type { Category, MerchantEntry } from '../types';

/**
 * Data-driven merchant dictionary for Indian subscriptions, SIPs, EMIs, insurance, and utilities.
 * Add new merchants here without modifying parser logic.
 * See CONTRIBUTING-PARSERS.md for instructions.
 */
export const MERCHANTS: MerchantEntry[] = [
  // OTT & Entertainment
  {
    id: 'netflix',
    name: 'Netflix',
    aliases: [
      'netflix.com',
      'netflix entertainment',
      'netflix india',
      'netflix services',
      'netflix',
      'nflx',
    ],
    category: 'ott',
    logoInitial: 'N',
    cancelGuideId: 'netflix',
    defaultRail: 'card_si',
  },
  {
    id: 'amazon-prime',
    name: 'Amazon Prime',
    aliases: [
      'amazon prime',
      'prime video',
      'primevideo',
      'amzn prime',
      'amazonprime',
      'amazon prime membership',
    ],
    category: 'ott',
    logoInitial: 'P',
    cancelGuideId: 'amazon-prime',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'jiohotstar',
    name: 'JioHotstar',
    aliases: [
      'jiohotstar',
      'jio hotstar',
      'disney+ hotstar',
      'disney hotstar',
      'hotstar',
      'novi digital',
      'jiocinema',
    ],
    category: 'ott',
    logoInitial: 'JH',
    cancelGuideId: 'jiohotstar',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    aliases: ['spotify india', 'spotify ab', 'spotify.com', 'spotify'],
    category: 'ott',
    logoInitial: 'S',
    cancelGuideId: 'spotify',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'youtube-premium',
    name: 'YouTube Premium',
    aliases: [
      'youtube premium',
      'youtube.com',
      'google youtube',
      'yt premium',
      'youtubepremium',
      'youtube music',
    ],
    category: 'ott',
    logoInitial: 'YT',
    cancelGuideId: 'youtube-premium',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'zee5',
    name: 'ZEE5',
    aliases: ['zee5', 'zee entertainment', 'zee 5'],
    category: 'ott',
    logoInitial: 'Z5',
    cancelGuideId: 'zee5',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'sonyliv',
    name: 'SonyLIV',
    aliases: ['sonyliv', 'sony liv', 'culver max', 'sony pictures networks'],
    category: 'ott',
    logoInitial: 'SL',
    cancelGuideId: 'sonyliv',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'audible',
    name: 'Audible',
    aliases: ['audible india', 'audible.in', 'audible'],
    category: 'ott',
    logoInitial: 'Au',
    cancelGuideId: 'amazon-prime',
    defaultRail: 'card_si',
  },
  {
    id: 'jiosaavn',
    name: 'JioSaavn',
    aliases: ['jiosaavn', 'saavn'],
    category: 'ott',
    logoInitial: 'JS',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'times-prime',
    name: 'Times Prime',
    aliases: ['times prime', 'timesprime'],
    category: 'ott',
    logoInitial: 'TP',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },

  // App Store / Play Store
  {
    id: 'google-one',
    name: 'Google One',
    aliases: ['google one', 'google storage', 'google *google one'],
    category: 'app_store',
    logoInitial: 'G1',
    cancelGuideId: 'google-play',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'google-play',
    name: 'Google Play',
    aliases: [
      'google play',
      'googleplay',
      'google *play',
      'google india digital',
      'gplay',
    ],
    category: 'app_store',
    logoInitial: 'GP',
    cancelGuideId: 'google-play',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'apple-subscriptions',
    name: 'Apple Services',
    aliases: [
      'apple.com/bill',
      'apple services',
      'apple media services',
      'apple one',
      'apple music',
      'apple tv+',
      'icloud+',
      'icloud',
      'itunes',
      'app store',
    ],
    category: 'app_store',
    logoInitial: 'Ap',
    cancelGuideId: 'apple-subscriptions',
    defaultRail: 'card_si',
  },

  // Investments (SIP)
  {
    id: 'groww-sip',
    name: 'Groww SIP',
    aliases: [
      'groww mutual fund',
      'groww sip',
      'nextbillion technology',
      'nextbillion',
      'iccl-groww',
      'groww',
    ],
    category: 'investment',
    logoInitial: 'Gr',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },
  {
    id: 'zerodha-coin',
    name: 'Zerodha Coin SIP',
    aliases: [
      'zerodha coin',
      'coin by zerodha',
      'zerodha broking',
      'zerodha sip',
      'zerodha',
    ],
    category: 'investment',
    logoInitial: 'ZC',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },
  {
    id: 'ppfas-mf',
    name: 'Parag Parikh MF SIP',
    aliases: ['parag parikh', 'ppfas mutual fund', 'ppfas'],
    category: 'investment',
    logoInitial: 'PP',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },
  {
    id: 'hdfc-mf',
    name: 'HDFC Mutual Fund SIP',
    aliases: ['hdfc mutual fund', 'hdfc mf', 'hdfcamc'],
    category: 'investment',
    logoInitial: 'HM',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },
  {
    id: 'sbi-mf',
    name: 'SBI Mutual Fund SIP',
    aliases: ['sbi mutual fund', 'sbi mf', 'sbimf'],
    category: 'investment',
    logoInitial: 'SM',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },
  {
    id: 'icici-pru-mf',
    name: 'ICICI Prudential MF SIP',
    aliases: ['icici prudential mf', 'icici pru mf', 'icici prudential mutual fund'],
    category: 'investment',
    logoInitial: 'IP',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },
  {
    id: 'kuvera-sip',
    name: 'Kuvera SIP',
    aliases: ['kuvera', 'bse star mf', 'indian clearing corp', 'iccl sip', 'et money', 'etmoney', 'paytm money', 'smallcase'],
    category: 'investment',
    logoInitial: 'MF',
    cancelGuideId: 'sip-pause',
    defaultRail: 'nach',
  },

  // Insurance
  {
    id: 'hdfc-ergo',
    name: 'HDFC ERGO Insurance',
    aliases: ['hdfc ergo', 'hdfcergo'],
    category: 'insurance',
    logoInitial: 'HE',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'hdfc-life',
    name: 'HDFC Life Insurance',
    aliases: ['hdfc life', 'hdfclife'],
    category: 'insurance',
    logoInitial: 'HL',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'lic-india',
    name: 'LIC of India',
    aliases: ['lic of india', 'lic india', 'life insurance corp', 'lic premium', 'lic'],
    category: 'insurance',
    logoInitial: 'LI',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'icici-lombard',
    name: 'ICICI Lombard',
    aliases: ['icici lombard', 'icicilombard'],
    category: 'insurance',
    logoInitial: 'IL',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'star-health',
    name: 'Star Health Insurance',
    aliases: ['star health', 'starhealth'],
    category: 'insurance',
    logoInitial: 'SH',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'acko-insurance',
    name: 'Acko Insurance',
    aliases: ['acko general', 'acko insurance', 'acko'],
    category: 'insurance',
    logoInitial: 'Ak',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'max-life',
    name: 'Axis Max Life Insurance',
    aliases: ['axis max life', 'max life', 'maxlife', 'tata aia', 'niva bupa', 'care health'],
    category: 'insurance',
    logoInitial: 'ML',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },

  // Loans & EMIs
  {
    id: 'hdfc-loan-emi',
    name: 'HDFC Bank Loan EMI',
    aliases: [
      'hdfc bank loan',
      'hdfc home loan',
      'hdfc personal loan',
      'hdfc car loan',
      'hdfc ltd',
      'hdfc loan emi',
      'hdfc emi',
    ],
    category: 'loan_emi',
    logoInitial: 'HL',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'bajaj-finserv-emi',
    name: 'Bajaj Finserv EMI',
    aliases: ['bajaj finserv', 'bajaj finance', 'bfl emi'],
    category: 'loan_emi',
    logoInitial: 'BF',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'icici-loan-emi',
    name: 'ICICI Bank Loan EMI',
    aliases: [
      'icici home loan',
      'icici personal loan',
      'icici car loan',
      'icici bank loan',
      'icici emi',
    ],
    category: 'loan_emi',
    logoInitial: 'IL',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'sbi-loan-emi',
    name: 'SBI Loan EMI',
    aliases: ['sbi home loan', 'sbi car loan', 'sbi personal loan', 'sbi loan', 'sbi emi'],
    category: 'loan_emi',
    logoInitial: 'SB',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'axis-loan-emi',
    name: 'Axis Bank Loan EMI',
    aliases: ['axis bank loan', 'axis home loan', 'axis personal loan', 'axis emi'],
    category: 'loan_emi',
    logoInitial: 'Ax',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },
  {
    id: 'idfc-loan-emi',
    name: 'IDFC FIRST Loan EMI',
    aliases: ['idfc first loan', 'idfc loan', 'idfc emi'],
    category: 'loan_emi',
    logoInitial: 'ID',
    cancelGuideId: 'card-si',
    defaultRail: 'nach',
  },

  // Utilities & Telecom
  {
    id: 'airtel',
    name: 'Airtel Postpaid / Fiber',
    aliases: [
      'airtel postpaid',
      'airtel fiber',
      'airtel xstream',
      'airtel black',
      'bharti airtel',
      'airtel',
    ],
    category: 'utilities',
    logoInitial: 'Ai',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'jio-fiber',
    name: 'JioFiber / Jio Postpaid',
    aliases: ['jio fiber', 'jiofiber', 'jio postpaid', 'jio airfiber', 'reliance jio'],
    category: 'utilities',
    logoInitial: 'Ji',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'act-fibernet',
    name: 'ACT Fibernet',
    aliases: ['act fibernet', 'act broadband', 'atria convergence'],
    category: 'utilities',
    logoInitial: 'AC',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'vi-postpaid',
    name: 'Vi Postpaid',
    aliases: ['vi postpaid', 'vodafone idea', 'vodafone postpaid'],
    category: 'utilities',
    logoInitial: 'Vi',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'tata-play',
    name: 'Tata Play',
    aliases: ['tata play', 'tataplay', 'tata sky'],
    category: 'utilities',
    logoInitial: 'TP',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'electricity-bill',
    name: 'Electricity Auto-Pay',
    aliases: [
      'bescom',
      'tata power',
      'adani electricity',
      'msedcl',
      'bses rajdhani',
      'bses yamuna',
      'bses',
      'cesc',
    ],
    category: 'utilities',
    logoInitial: 'El',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },

  // Other common subscriptions
  {
    id: 'cult-fit',
    name: 'Cult.fit',
    aliases: ['cult.fit', 'cultfit', 'cure.fit', 'curefit'],
    category: 'other',
    logoInitial: 'Cf',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'chatgpt-plus',
    name: 'ChatGPT Plus',
    aliases: ['openai', 'chatgpt', 'chatgpt plus'],
    category: 'other',
    logoInitial: 'AI',
    cancelGuideId: 'card-si',
    defaultRail: 'card_si',
  },
  {
    id: 'linkedin-premium',
    name: 'LinkedIn Premium',
    aliases: ['linkedin premium', 'linkedin'],
    category: 'other',
    logoInitial: 'in',
    cancelGuideId: 'card-si',
    defaultRail: 'card_si',
  },
  {
    id: 'adobe-cc',
    name: 'Adobe Creative Cloud',
    aliases: ['adobe systems', 'adobe.com', 'adobe creative', 'adobe'],
    category: 'other',
    logoInitial: 'Ad',
    cancelGuideId: 'card-si',
    defaultRail: 'card_si',
  },
  {
    id: 'microsoft-365',
    name: 'Microsoft 365',
    aliases: ['microsoft 365', 'microsoft*office', 'office 365', 'microsoft', 'xbox game pass'],
    category: 'other',
    logoInitial: 'MS',
    cancelGuideId: 'card-si',
    defaultRail: 'card_si',
  },
  {
    id: 'the-ken',
    name: 'The Ken',
    aliases: ['the ken', 'ken media'],
    category: 'other',
    logoInitial: 'TK',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'swiggy-one',
    name: 'Swiggy One',
    aliases: ['swiggy one'],
    category: 'other',
    logoInitial: 'Sw',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
  {
    id: 'zomato-gold',
    name: 'Zomato Gold',
    aliases: ['zomato gold'],
    category: 'other',
    logoInitial: 'Zm',
    cancelGuideId: 'upi-autopay',
    defaultRail: 'upi_autopay',
  },
];

interface AliasMatchTarget {
  entry: MerchantEntry;
  alias: string;
  regex: RegExp;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const COMPILED_ALIASES: AliasMatchTarget[] = MERCHANTS.flatMap((entry) =>
  entry.aliases.map((alias) => {
    const escaped = escapeRegExp(alias.toLowerCase());
    // Enforce non-alphanumeric boundaries so short aliases like "lic" don't match "public" or "click".
    const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
    return { entry, alias, regex };
  })
).sort((a, b) => b.alias.length - a.alias.length);

export function findMerchantByText(text: string): MerchantEntry | null {
  const lower = text.toLowerCase();
  for (const target of COMPILED_ALIASES) {
    if (target.regex.test(lower)) {
      return target.entry;
    }
  }
  return null;
}

export function getMerchantById(id: string): MerchantEntry | undefined {
  return MERCHANTS.find((m) => m.id === id);
}

/**
 * Clean up an unrecognized raw merchant string extracted from an SMS or CSV narration.
 */
export function normalizeUnknownMerchant(raw: string): {
  id: string;
  name: string;
  logoInitial: string;
  category: Category;
} {
  let cleaned = raw
    .replace(/\b(?:upi|nach|ach|ecs|si|dr|cr|pos|vpa|info|ref|utr|txn|autopay|mandate)\b/gi, ' ')
    .replace(/@[a-z0-9._-]+/gi, ' ')
    .replace(/\b\d{4,}\b/g, ' ')
    .replace(/[*/|#_~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip trailing prepositions or boilerplate
  cleaned = cleaned.replace(/\s+(?:on|via|for|from|using|with|dated|avl|bal|not|if)$/i, '').trim();

  if (!cleaned || cleaned.length < 2) {
    cleaned = 'Unknown Merchant';
  }

  // Title case words while preserving short uppercase acronyms
  const name = cleaned
    .split(' ')
    .filter(Boolean)
    .slice(0, 4)
    .map((w) => {
      if (w.length <= 3 && w === w.toUpperCase() && /^[A-Z0-9]+$/.test(w)) {
        return w;
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown-merchant';

  const words = name.split(' ').filter(Boolean);
  const logoInitial =
    words.length >= 2
      ? `${words[0]?.[0] ?? 'M'}${words[1]?.[0] ?? ''}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  const lower = raw.toLowerCase();
  let category: Category = 'other';
  if (/\b(?:sip|mutual\s*fund|mf\b|amc)\b/.test(lower)) {
    category = 'investment';
  } else if (/\b(?:emi|loan|finserv|finance)\b/.test(lower)) {
    category = 'loan_emi';
  } else if (/\b(?:insurance|policy|premium|health\s*cover)\b/.test(lower)) {
    category = 'insurance';
  } else if (/\b(?:broadband|fiber|postpaid|electricity|power|gas|water|telecom|dth)\b/.test(lower)) {
    category = 'utilities';
  }

  return { id: slug, name, logoInitial, category };
}
