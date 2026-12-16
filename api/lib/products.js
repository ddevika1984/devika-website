/* ------------------------------------------------------------------
   What each offering costs, what to call it, which Calendly event type
   to send the buyer to, and how many sessions they just bought.

   Products are looked up BY PRICE. That needs explaining, because it is
   not the obvious choice.

   These offerings are Razorpay *Payment Pages*, not Payment Links. A
   Payment Link carries a Reference ID that a webhook can read, which
   would be the natural thing to key on. Payment Pages have no equivalent:
   the dashboard shows a "Payment Page Title" and a pl_... id against each
   payment, but neither is in the payment.captured webhook payload, and
   notes, description and invoice_id all arrive empty. The amount is the
   only thing in the payload that distinguishes one offering from another.

   This works because every price here is distinct, and that is a real
   constraint, not a coincidence to rely on quietly:

   **If two offerings are ever priced the same, this breaks**, and it
   breaks silently - whichever is listed first wins and the other one's
   buyers get sent to the wrong Calendly. If a price changes, change it
   here in the same breath. Anything unrecognised is recorded and left
   alone rather than guessed at, and logged so it can be spotted.

   Prices must agree with the Razorpay page, same rule as the CH array in
   assets/data.js. Verified against that array as of the first build.

   Calendly URLs are placeholders until the real event types exist.
   ------------------------------------------------------------------ */

const PRODUCTS = {
  'discovery-call': {
    amount: 2500,
    name: 'Discovery call',
    calendlyUrl: 'https://calendly.com/drddevikakamat--holisticwellness/soul-alchemy',
    sessionsTotal: 1
  },
  'counsel-1-online': {
    amount: 8000,
    name: 'Holistic counseling (1 session, online)',
    calendlyUrl: 'https://calendly.com/drddevikakamat--holisticwellness/holistic-councilling-rewiring-energy-alignment',
    sessionsTotal: 1
  },
  /* In-person has no Calendly link on purpose - location and time vary,
     so Devika sorts it out over WhatsApp herself after payment rather
     than through Calendly. `whatsapp` is a phone number in international
     format (no +, no spaces) that api/book.js uses to show a "message on
     WhatsApp" button instead of the usual Calendly/email one - see that
     file. */
  'counsel-1-person': {
    amount: 10000,
    name: 'Holistic counseling (1 session, in person)',
    calendlyUrl: '',
    sessionsTotal: 1,
    whatsapp: '919324452512'
  },
  'nutrition-4': {
    amount: 12700,
    name: 'Integrative nutrition (1 month)',
    calendlyUrl: 'https://calendly.com/drddevikakamat--holisticwellness/integrative-nutrition',
    sessionsTotal: 4
  },
  'nutrition-12': {
    amount: 35000,
    name: 'Integrative nutrition (3 months)',
    calendlyUrl: 'https://calendly.com/drddevikakamat--holisticwellness/integrative-nutrition',
    sessionsTotal: 12
  },
  /* Membership, not a booking - no Calendly event, so no booking email.
     `membership.durationDays` is how long one payment covers, used by the
     webhook to stamp a paid_through date in the Bookings sheet so a
     monthly Apps Script pass can flag whoever has lapsed.

     "Monthly" is the try-it plan: one Payment Page payment, ₹1,198,
     covers one month, nothing auto-renews - to keep going, they pay
     again by hand next month.

     "Annual" (shown on the site as "Auto-renew"; the key stays
     meditation-annual because Razorpay Redirect URLs point at it) is the
     commit plan: a real Razorpay *Subscription*
     (auto-charged, cancel anytime), already live at the picker's
     `annual` href. It charges the same ₹1,198 every ~30 days on its
     own, which means **its amount collides with meditation-monthly on
     purpose** - the usual "every offering needs a distinct price" rule
     does not apply here. The webhook tells the two apart a different
     way: a subscription charge's payload carries a `subscription`
     entity that a one-time Payment Page payment never has, so
     webhooks/razorpay.js checks for that first and only falls back to
     amount-matching (which is what actually finds meditation-monthly)
     when it is absent. See that file for the detail. */
  /* Neither plan has a Calendly event, and neither gets the ordinary
     "email us" fallback either - both go straight to the WhatsApp
     *group* invite. api/book.js checks whatsappGroup before
     whatsapp/calendlyUrl and shows a "join the group" page with this
     link instead of the usual booking or contact copy. */
  'meditation-monthly': {
    amount: 1198,
    name: 'Meditation Club (monthly, one-time)',
    calendlyUrl: '',
    sessionsTotal: 0,
    membership: { durationDays: 30 },
    whatsappGroup: 'https://chat.whatsapp.com/D4QZ0xrQFtpKXCrj5Lsu8C?mode=gi_t'
  },
  'meditation-annual': {
    amount: 1198,
    name: 'Meditation Club (auto-renew subscription)',
    calendlyUrl: '',
    sessionsTotal: 0,
    membership: { durationDays: 30 },
    whatsappGroup: 'https://chat.whatsapp.com/D4QZ0xrQFtpKXCrj5Lsu8C?mode=gi_t'
  },
  /* A one-month Meditation Club gift voucher. Priced the same ₹1,198 as
     Monthly at Devika's choice, so the amount cannot tell the two apart,
     and productForAmount(1198) still answers meditation-monthly (it takes
     the first match, which is why this entry must stay below it). What
     marks a payment as a gift instead is the redirect: the gift Payment
     Page sends the buyer to /api/book?p=meditation-gift, which records
     the payment id as a gift in the Bookings sheet (mark_gift) and then
     shows the voucher page, /gift-voucher, whose code is that payment id.
     No membership here: the recipient's month starts when they redeem,
     which Devika handles by hand. */
  'meditation-gift': {
    amount: 1198,
    name: 'Meditation Club gift voucher (1 month)',
    calendlyUrl: '',
    sessionsTotal: 0,
    gift: { validMonths: 3 }
  }
};

/* The paid guides have no Calendly event behind them either, so their
   payments are recorded without a booking email the same way. */
function productForAmount(rupees) {
  const amount = Number(rupees);
  if (!amount) return null;
  const key = Object.keys(PRODUCTS).find(k => PRODUCTS[k].amount === amount);
  return key ? { key, ...PRODUCTS[key] } : null;
}

function productFor(key) {
  return PRODUCTS[key] ? { key, ...PRODUCTS[key] } : null;
}

/* Builds the Calendly link that goes into every email we send.

   utm_source carries the product key and utm_content carries the Razorpay
   payment id. Calendly passes both straight through to its webhook, which
   is how api/webhooks/calendly.js matches a booking back to the exact
   payment without guessing from a name or email the person may have typed
   differently. Every link we hand out has to carry them, including the
   follow-up and reschedule links, or that booking lands on no row. */
function bookingUrl(product, { paymentId, name, email } = {}) {
  if (!product || !product.calendlyUrl) return '';
  const params = new URLSearchParams({ hide_gdpr_banner: '1' });
  if (name) params.set('name', name);
  if (email) params.set('email', email);
  if (product.key) params.set('utm_source', product.key);
  if (paymentId) params.set('utm_content', paymentId);
  return `${product.calendlyUrl}?${params.toString()}`;
}

module.exports = { PRODUCTS, productFor, productForAmount, bookingUrl };
