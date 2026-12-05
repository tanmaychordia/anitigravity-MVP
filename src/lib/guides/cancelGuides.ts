export interface CancelGuide {
  id: string;
  title: string;
  subtitle: string;
  steps: string[];
  officialUrl: string;
  officialLabel: string;
  lastChecked: string;
  note?: string;
}

/**
 * Curated cancel & pause guides for major Indian OTTs, app stores, UPI AutoPay, card SI, and SIPs.
 * Steps are kept intentionally general and pair with the official help page for exact current flows.
 */
export const CANCEL_GUIDES: Record<string, CancelGuide> = {
  netflix: {
    id: 'netflix',
    title: 'Cancel or pause Netflix',
    subtitle: 'Cancel before your next billing date to keep access through the current period.',
    steps: [
      'Sign in to Netflix in a web browser (the mobile app redirects to your account page).',
      'Open Account settings from your profile menu.',
      'Select Membership / Plan details and choose the option to cancel your membership.',
      'Confirm cancellation. If you pay via UPI AutoPay or an app store, verify the mandate is stopped there too.',
    ],
    officialUrl: 'https://help.netflix.com/en/node/407',
    officialLabel: 'Netflix official cancellation help',
    lastChecked: '2026-12-05',
  },
  'amazon-prime': {
    id: 'amazon-prime',
    title: 'Cancel Amazon Prime',
    subtitle: 'Manage Prime auto-renewal from your Amazon India account.',
    steps: [
      'Open Amazon.in (app or browser) and sign in.',
      'Go to Your Account → Prime Membership.',
      'Open Manage Membership / Update, cancel and more.',
      'Select End Membership and follow the confirmation prompts.',
    ],
    officialUrl: 'https://www.amazon.in/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y',
    officialLabel: 'Amazon India Prime help page',
    lastChecked: '2026-12-05',
  },
  jiohotstar: {
    id: 'jiohotstar',
    title: 'Cancel JioHotstar',
    subtitle: 'Cancel inside your JioHotstar account or the billing platform you subscribed through.',
    steps: [
      'Open JioHotstar in a browser or app and sign in with your registered mobile number.',
      'Go to My Space / Help & Settings → Subscription details.',
      'Choose Cancel Subscription / Turn off Auto-Renewal and confirm.',
      'If subscribed via Google Play, Apple, or UPI AutoPay, cancel the mandate in that app as well.',
    ],
    officialUrl: 'https://help.hotstar.com/',
    officialLabel: 'JioHotstar official Help Centre',
    lastChecked: '2026-12-05',
  },
  spotify: {
    id: 'spotify',
    title: 'Cancel Spotify Premium',
    subtitle: 'Your playlists stay intact when you switch back to the free tier.',
    steps: [
      'Sign in to your Spotify account page in a web browser (spotify.com/account).',
      'Open Your Plan / Manage your subscription.',
      'Select the option to cancel Premium and confirm on the next screen.',
      'If you pay via UPI AutoPay, you can also revoke the mandate in your UPI app.',
    ],
    officialUrl: 'https://support.spotify.com/in-en/article/cancel-premium/',
    officialLabel: 'Spotify India cancellation guide',
    lastChecked: '2026-12-05',
  },
  'youtube-premium': {
    id: 'youtube-premium',
    title: 'Cancel or pause YouTube Premium',
    subtitle: 'You can either pause for up to 6 months or cancel completely.',
    steps: [
      'Open YouTube and tap your profile picture → Paid memberships (or Purchases and memberships).',
      'Select your YouTube Premium membership.',
      'Choose Deactivate, then pick Pause instead or Continue to cancel.',
      'Confirm to stop future auto-debits.',
    ],
    officialUrl: 'https://support.google.com/youtube/answer/6308278',
    officialLabel: 'YouTube official help page',
    lastChecked: '2026-12-05',
  },
  'google-play': {
    id: 'google-play',
    title: 'Cancel Google Play / Google One subscriptions',
    subtitle: 'Applies to any Android app subscription or Google One storage plan billed through Play.',
    steps: [
      'Open the Google Play Store app (or play.google.com) signed into the right Google account.',
      'Tap your profile icon → Payments & subscriptions → Subscriptions.',
      'Select the subscription you want to stop.',
      'Tap Cancel subscription and follow the confirmation steps.',
    ],
    officialUrl: 'https://support.google.com/googleplay/answer/7018481',
    officialLabel: 'Google Play official cancel guide',
    lastChecked: '2026-12-05',
  },
  'apple-subscriptions': {
    id: 'apple-subscriptions',
    title: 'Cancel Apple / App Store / iCloud+ subscriptions',
    subtitle: 'Manage all Apple-billed apps, Apple Music, Apple One, and iCloud+ from one screen.',
    steps: [
      'On an iPhone or iPad, open Settings and tap your Apple Account name at the top.',
      'Tap Subscriptions to see every active recurring plan.',
      'Select the subscription you want to end.',
      'Tap Cancel Subscription (for iCloud+, open iCloud → Manage Account Storage → Change Storage Plan).',
    ],
    officialUrl: 'https://support.apple.com/en-in/118428',
    officialLabel: 'Apple India official subscription guide',
    lastChecked: '2026-12-05',
  },
  zee5: {
    id: 'zee5',
    title: 'Cancel ZEE5',
    subtitle: 'Turn off auto-renewal from your ZEE5 subscription settings.',
    steps: [
      'Sign in to ZEE5 on the website or mobile app.',
      'Open your Profile / Menu → My Subscription.',
      'Select Cancel Renewal and confirm your choice.',
      'If billed via Google Play, Apple, or UPI AutoPay, cancel the recurring mandate there too.',
    ],
    officialUrl: 'https://helpcenter.zee5.com/',
    officialLabel: 'ZEE5 Help Center',
    lastChecked: '2026-12-05',
  },
  sonyliv: {
    id: 'sonyliv',
    title: 'Cancel SonyLIV',
    subtitle: 'Stop auto-renewal from SonyLIV account settings or your UPI/app store.',
    steps: [
      'Sign in to SonyLIV on the app or web.',
      'Go to My Account → Subscription / Payment details.',
      'Choose Cancel Auto-Renewal and confirm.',
      'If you paid through UPI AutoPay or an app store, verify the mandate is revoked there.',
    ],
    officialUrl: 'https://www.sonyliv.com/help',
    officialLabel: 'SonyLIV Help & Support',
    lastChecked: '2026-12-05',
  },
  'upi-autopay': {
    id: 'upi-autopay',
    title: 'Pause or cancel a UPI AutoPay mandate',
    subtitle: 'Works across Google Pay, PhonePe, Paytm, and BHIM.',
    steps: [
      'Open the UPI app where you originally approved the mandate (Google Pay, PhonePe, Paytm, or BHIM).',
      'Go to Profile / Payment Settings → Autopay (or Automatic Payments / Mandates).',
      'Select the active merchant mandate from the list.',
      'Choose Pause or Cancel / Revoke Autopay and enter your UPI PIN to confirm.',
    ],
    officialUrl: 'https://www.npci.org.in/what-we-do/upi-autopay/product-overview',
    officialLabel: 'NPCI UPI AutoPay official overview',
    lastChecked: '2026-12-05',
    note: 'Cancel at least 24 hours before the debit date so an already-initiated pre-debit does not go through.',
  },
  'card-si': {
    id: 'card-si',
    title: 'Modify or cancel a Card Standing Instruction / e-Mandate',
    subtitle: 'RBI rules require Indian banks to provide a central portal to manage card e-mandates.',
    steps: [
      'Log in to your card issuer’s e-Mandate / SIHub portal (link is usually included in your pre-debit SMS/email) or your bank’s NetBanking / mobile app.',
      'Open Cards → Standing Instructions / Recurring Payments / e-Mandates.',
      'Select the merchant mandate you want to stop.',
      'Choose Cancel / Revoke Mandate and confirm with OTP.',
    ],
    officialUrl: 'https://www.rbi.org.in/commonman/English/Scripts/FAQs.aspx',
    officialLabel: 'RBI consumer FAQs on e-mandates',
    lastChecked: '2026-12-05',
    note: 'For loans and insurance policies, check with your lender or insurer before revoking NACH to avoid bounce charges or policy lapse.',
  },
  'sip-pause': {
    id: 'sip-pause',
    title: 'Pause or stop a Mutual Fund SIP',
    subtitle: 'Stop the SIP on your investment platform first before revoking any bank NACH mandate.',
    steps: [
      'Open the platform or AMC portal where you created the SIP (e.g., Groww, Zerodha Coin, Kuvera, MFCentral, or the AMC website).',
      'Go to your active SIPs list and open the specific fund SIP.',
      'Choose Pause SIP (for 1–3 months) or Cancel / Stop SIP and authenticate via OTP.',
      'Submit the request at least 7–10 days before the next SIP installment date; do not revoke the bank NACH mandate until the SIP itself is stopped.',
    ],
    officialUrl: 'https://www.mfcentral.com/',
    officialLabel: 'MFCentral (official CAMS & KFintech portal)',
    lastChecked: '2026-12-05',
    note: 'Revoking a NACH mandate while a SIP is still active can cause bank bounce penalties.',
  },
};

export function getCancelGuide(guideId: string): CancelGuide {
  return CANCEL_GUIDES[guideId] ?? CANCEL_GUIDES['upi-autopay']!;
}
