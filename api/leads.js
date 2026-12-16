/* ------------------------------------------------------------------
   The form on the free guide pages (e.g. /teba-reset) posts here before
   showing the download. It saves the person's name, email and WhatsApp
   number to the "Leads" tab of the Bookings sheet (see
   sheets/bookings-webapp.gs), so Devika can follow up about the TEBA
   masterclass and anything else they asked to hear about.

   The download is never held hostage to the sheet: if the sheet is not
   set up, or Google is slow, the person still gets their guide and the
   failure is only logged. Bad input (no consent, an email or number
   that cannot be real) is refused so the form can say what to fix.

   "website" is a honeypot field hidden from people. Bots fill it in;
   those submissions are answered as if they worked and never saved.
   ------------------------------------------------------------------ */

const { recordLead } = require('./lib/bookings-sheet.js');

function clean(v, max) {
  return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
}

/* Keeps the digits and a leading +. A bare 10-digit number is taken to
   be Indian, since that is most of Devika's audience. */
function phone(v) {
  const s = clean(v, 30);
  const digits = s.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return '';
  if (s.startsWith('+')) return '+' + digits;
  if (digits.length === 10) return '+91' + digits;
  return '+' + digits;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  if (body.website) return res.status(200).json({ ok: true });

  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const whatsapp = phone(body.whatsapp);
  const source = clean(body.source, 40) || 'unknown';

  if (!name) return res.status(400).json({ error: 'name' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'email' });
  if (!whatsapp) return res.status(400).json({ error: 'whatsapp' });
  if (body.consent !== true) return res.status(400).json({ error: 'consent' });

  try {
    await recordLead({ name, email, whatsapp, source, consent: true });
    return res.status(200).json({ ok: true, saved: true });
  } catch (err) {
    console.error('lead not saved:', err.message, source, email);
    return res.status(200).json({ ok: true, saved: false });
  }
};
