# Working on this repo

This is the website for Dr. Devika Kamat. It is a **plain static site**. No framework, no
build step, no package.json. Vercel serves the files exactly as they sit here.

Read this before changing anything.

## The golden rules

1. **Never change a payment link without being asked to.** Every `rzp.io` URL in
   `assets/data.js` points at a live Razorpay page that takes real money. A wrong link
   sends someone to the wrong product, or to a 404 after they have decided to pay.
   If a price shown on the site and the price on the Razorpay page disagree, say so and
   stop. Do not "fix" it by guessing.
2. **Do not add a build step, framework, bundler or package manager.** If something seems
   to need one, it almost certainly does not. Ask first.
3. **Push straight to `main`.** Pushing to `main` deploys to the live site immediately.
   That is fine, since a follow-up edit can always be pushed right after — but it means
   there is no review step between a change and it going live, so take extra care with
   anything in golden rule 1.
4. **Do not commit secrets.** There are none here today and it should stay that way.
   Anything sensitive belongs in Vercel's environment variables.

## Where things live

| I want to change... | Edit this |
|---|---|
| The six paid/booked offerings: titles, prices, descriptions, links | the `CH` array in `assets/data.js` |
| The email address, the events source | the `CONFIG` object in `assets/data.js` |
| Hero copy, the About section, the footer, the disclaimer | `index.html` |
| Colours, spacing, layout, animation | `assets/styles.css` |
| Events shown in the Events section | `content/events.json` (until the Google Sheet is connected) |
| The downloadable guides | `content/guides.json` |
| Reviews shown in the Reviews section | `content/reviews.json` (until the Google Sheet is connected) |
| The Gallery photos | `<img>` tags directly in `index.html`'s `#gallery` section, files in `images/gallery/` |
| Photos | `images/` |

## The `CH` array

Lives in `assets/data.js`, alongside `CONFIG`. One entry per offering, in the order they
appear on the page. The order of this array also drives the spine navigation and the
Offerings dropdown, so reordering it reorders the whole site.

`assets/data.js` is loaded before `assets/detail.js`, `assets/chapter.js` and
`assets/site.js` on `index.html`, and before `assets/detail.js` and `assets/chapter.js`
on `offering.html`. Both pages render a chapter from the same `CH` array; see "Event,
guide and offering detail pages" below.

The hero says "Seven ways to come back to yourself," which is the six `CH` entries plus
Events, counted as the seventh way to work together. If an entry is added to or removed
from `CH`, that headline (and the matching line in the hero card and the og:description)
needs updating by hand, it is not calculated from the array length.

Each entry:

- `id` — must stay unique and must not change (links point at it)
- `key`, `sans`, `en` — the chakra labelling
- `c`, `bg`, `fg` — accent, background and foreground colour for that chapter
- `t`, `for_`, `det`, `det2` — the copy. `t`, the title, also becomes that offering's
  slug on `offering.html` (see below), so changing a title changes its URL.
- `f` — the fact rows, as `[label, value]` pairs
- `cta` — `{label, href}`. If `href` is empty the button falls back to an email link.
- `img` — path to the photo
- `picker` — on the counselling, nutrition and Meditation Club chapters, see below. Each
  `prices` entry can carry an optional `sub`, a line shown under the price
- `guides` — only on the guides chapter, makes it render from `content/guides.json`
- `page` — optional path to a hand-built page for this offering (e.g.
  `/integrative-nutrition`). The chapter gets a "Read more" button beside its booking
  button, `offering.html` redirects there, and the JSON-LD and sitemap use it.

## The counselling picker

The throat chapter (a single 60 to 90 minute session) has two Razorpay links behind one
offering, online or in person. The `picker` object is `{groups, prices}`: `groups` is an
ordered list of `{key, opts}` toggles to render, and `prices` maps the selected option
values, joined with `-` in group order, to a price and a link. With one group the key is
just that group's value, unjoined:

```
picker:{
  groups:[{key:"places",opts:[["online","Online"],["person","In person"]]}],
  prices:{
    online:{price:"₹8,000",  href:"https://rzp.io/rzp/JXSLclA"},
    person:{price:"₹10,000", href:"https://rzp.io/rzp/3BS7M02S"}
  }
}
```

Every combination the `groups` can produce must have a matching entry in `prices` or the
picker breaks. The displayed price and the link must agree with the Razorpay page.

Changing any price here means changing the matching `amount` in `api/lib/products.js` too,
and no two offerings may share a price. See "Booking automation" below for why.

| | Online | In person |
|---|---|---|
| 1 session | ₹8,000 · JXSLclA | ₹10,000 · 3BS7M02S |

## Events, guides and reviews come from Google Sheets

Devika edits these spreadsheets. The site reads them and updates within about a minute.
No deploy, no pull request, nothing for a developer to do.

| Sheet | Columns |
|---|---|
| Devika website — Events | Title, Date, Time, Place, Format, Price, Detail, Link, Image, and optionally Page, Offline Link, Online Link |
| Devika website — Guides | Title, Detail, Format, Length, Price, File, Link, and optionally Page |
| Devika website — Reviews | Name, Review, Context, Rating |

`api/events.js`, `api/guides.js` and `api/reviews.js` read them through Google's gviz
endpoint and return clean JSON. The browser cannot call Google directly because Google
sends no CORS headers, which is the only reason these functions exist.

`Rating` is optional, 1 to 5; leaving it blank hides the stars for that review. `Context`
is a short line under the name, such as "Holistic counselling client". As with Events and
Guides, `SHEET_REVIEWS_ID` can be overridden with a Vercel environment variable if the
sheet is ever replaced, without touching the code.

Three things make this survive a spreadsheet being edited by a human:

- **Columns are matched by header name, not position.** Reordering or inserting a column
  changes nothing. Renaming a header does break that column, so do not rename them.
- **Dates come back typed**, as `Date(2026,9,6)` rather than a string, so there is no
  chance of reading 06/10 as either 6 October or 10 June. This is why the code uses the
  gviz JSON endpoint rather than CSV.
- **Only real date columns are parsed that way.** A time of day arrives as a datetime
  anchored to Google's 1899 epoch, so `11:00` in the Time column comes back as
  `Date(1899,11,30,11,0,0)`. Every column except a true date takes the cell's displayed
  value instead, which is what Devika sees in the sheet and expects on the page.
- **If a sheet is unreachable the page falls back** to the committed copy in `content/`.
  A broken sheet shows slightly stale content rather than an error.

Every sheet must stay shared as **Anyone with the link, Viewer**. If that is turned off,
Google answers 401 and the site silently drops back to `content/`.

Events with a date in the past are hidden automatically. Nothing needs deleting, so the
sheet doubles as her archive.

A guide with no usable `file` or `link` renders an "Ask for this" email button rather than
a dead download, so half-filled rows are safe.

Either column works. `File` is the intended home for a free guide and `Link` for a paid
one, but the code takes whichever actually holds an address, because that distinction
means nothing to the person filling in the sheet.

**File and Link must hold a pasted URL, not an inserted file.** Dropping a file into a
Sheets cell makes a chip, and the API returns only the chip's visible text, which is the
filename. There is no way to recover the Drive address from it, so `usableLink` in
`site.js` rejects anything without a scheme or a `files/`/`images/` path and the row
falls back to the email button. A Drive share link is accepted and rewritten to its
direct download form, so the button downloads rather than opening Drive's preview page.

**An event's `Image` column is optional and goes through that same `usableLink` check.**
Leave it blank and the event just shows without a photo, no fallback needed there since
it is not the only way to learn about the event. Paste a Drive share link, any direct
image URL, or a path to a photo already committed under `images/` (e.g.
`images/events/standing-tall.webp`, the convention for a flyer or "creative" made for one
specific event, alongside `images/gallery/` for general photos). Dropping an image file
straight into the cell produces the same unusable chip as above, so it is quietly ignored
rather than shown broken.

The sheet ids are in `api/events.js`, `api/guides.js` and `api/reviews.js`. They are not
secrets, since the sheets are link-readable anyway. `SHEET_EVENTS_ID`, `SHEET_GUIDES_ID`
and `SHEET_REVIEWS_ID` environment variables override them if the sheets are ever
replaced.

## Event, guide and offering detail pages

Every event, every guide, and every one of the six `CH` offerings also gets its own page,
so its title links to a URL that can be shared or dropped straight into an ad, an
Instagram bio, or a WhatsApp message, and opens straight to that one thing with its full
detail and its booking, buy or join button, rather than the visitor landing on the
homepage and having to scroll or click through to find it.

`event.html`, `guide.html` and `offering.html` are the three pages, one static template
each, reused for every row or entry. Which one to show comes from the URL:
`/event?e=<slug>`, `/guide?g=<slug>`, `/offering?o=<slug>`. `vercel.json`'s `cleanUrls`
is what turns `event.html` into `/event` on the live site; hitting `event.html` directly
also still works, which is how to test this locally with `python3 -m http.server`, since
clean URLs are a Vercel-only rewrite.

The slug is worked out from the title, not stored anywhere, so there is nothing to keep
in sync by hand. `assets/site.js` builds the link on the events and guides listings;
`assets/detail.js` (loaded by all three pages, and by `index.html`) rebuilds the same
slug from the data to find the matching row or `CH` entry. An event's slug also has its
date appended, since the same title can recur (a monthly circle), and would otherwise
collide; a guide's or offering's slug is just its title, since neither repeats. If a slug
matches nothing, the page shows a plain "not found" message with a link back to the site
rather than a broken page.

`event.html` and `guide.html` fetch the same `/api/events` and `/api/guides` the
homepage does, so they pick up a sheet edit within the same minute the homepage does,
and fall back to `content/events.json` / `content/guides.json` the same way if the sheet
is unreachable. There is nothing extra to maintain in the sheets themselves for this to
work. `offering.html` reads `CH` from `assets/data.js` directly, the same array the
homepage renders from, through the same `chapterHTML`/`wireChapter` functions in
`assets/chapter.js` that build and wire up each chapter on the homepage — so a chapter
looks and behaves identically whether it is seen embedded on the homepage or on its own
page, and there is only one place that knows how to render one, not two that can drift
apart.

Because the page is filled in by client-side JavaScript rather than rendered on the
server, a chat app or social network unfurling the link before a person opens it will
see the generic title and description in the page's `<head>`, not that specific item's.
Getting a specific event's, guide's or offering's own preview image and description into
a share card would need the page to be rendered server-side per slug, which is a bigger
change; ask before building that if it turns out to matter.

**Hand-built offering pages**: `integrative-nutrition.html` (`/integrative-nutrition`) is
the first, set via the nutrition entry's `page` field. It uses the `.devi` styles plus
`.plans` cards for its two lengths. **Both prices are written into the HTML** as well as
`assets/data.js` (the chapter's 1 month / 3 months picker) and `api/lib/products.js`, so a
price change touches all three:

| | Price | Razorpay | Product key |
|---|---|---|---|
| 1 month (4 sessions) | ₹12,700 | `hJMniutv` | `nutrition-4` |
| 3 months (12 sessions) | ₹35,000 | `IN90days` | `nutrition-12` |

Each Payment Page's Redirect URL should be `https://<site>/api/book?p=` plus its product key.

**As of 2 Oct 2026 the 3-month option is a WhatsApp enquiry, not a payment**: Razorpay's
per-payment limit on the account is below ₹35,000, so `IN90days` shows "amount exceeds
maximum payment amount allowed". Its picker entry carries `label:"Enquire about 3 months"`
and a `wa.me` href, and the page's two 3-month buttons match. Once Razorpay raises the
limit, point all three back at `IN90days` and drop the `label`.

**`meditation-club.html`** (`/meditation-club`) is the second, set the same way via the
Meditation Club entry's `page`. It used to be a `vercel.json` redirect to
`/offering?o=the-meditation-club`; that redirect is gone, and must not come back, since
`offering.html` now redirects to `/meditation-club` and the two would loop. Its ₹1,198 and
both Razorpay links (Monthly `TxHHo7r`, Auto-renew `RNKAxkAi`) are hand-written in the HTML
as well as the picker in `assets/data.js`, so a change touches both.

**Some events need more than the Events sheet's columns can hold**: a full brief, a
guide's bio, testimonials. Those get a hand-built one-off page instead, styled to match
(see `.devi` in `assets/styles.css`), with `devi-within.html` as the example. It is not
part of the slug system above; it is its own page at its own filename, `cleanUrls`
turning it into `/devi-within`. Its row in the Events sheet says so in the **Page**
column (`devi-within`, `/devi-within` or the full URL all work, see `ownPage()` in
`assets/detail.js`). With Page filled in, the event's whole row on the homepage links
there instead of to `event.html`, and `event.html` redirects there too, so an old
`/event?e=` link still lands in the right place.

**Offline Link / Online Link** are two optional Events sheet columns for an event sold at
two prices by format. Fill in either and the row's single "Reserve a place" button (fed
by `Link`) is replaced by "Book offline" and/or "Book online", one button per column that
holds a link (`eventButtons()` in `assets/detail.js`). Clearing Offline Link makes an
event online-only. A hand-built page
reads the same two columns from its own row, so the payment links live in one place:
`devi-within.html` fetches `/api/events`, finds the row whose Page is `devi-within`, and
points its two buttons there. Since 11 Oct 2026 Devi Within is online only: the page has just the
online button and price (₹2,000, hand-written in its HTML, which has to agree with the
Razorpay page per golden rule 1).

**`11-11.html`** (`/11-11`) is the 11/11 "Manifesting Through Your Angels" online
session on 11 Nov 2026, 7 PM IST. Its buttons default to `https://rzp.io/rzp/11:11Manifesting`
(a payment link, golden rule 1); the Events sheet row whose Page is `11-11` overrides it
with its Online Link, or else Link. Its price, ₹1,111, is written in the page and must
match the Razorpay page; a Price in that sheet row overrides it.

**`vision-boarding-2027.html`** (`/vision-boarding-2027`) is the "Vision Board and Theta
Visualisation Workshop", **in person in Chembur** on Wed 23 Dec 2026, 11.30 AM to 1 PM,
material provided (buyers may bring their own pictures). It was first planned for 12/12 at
Brindavan Terraces, Chembur, then moved online to 17 Dec at ₹1,800, then back in person on
20 Dec; it started life as `12-12.html`, and
`vercel.json` redirects `/12-12` to it, since that link may already have been shared. Its
price, **₹3,000**, is written in the page. Its buttons default to
`https://pages.razorpay.com/Visionboarding` (a payment link, golden rule 1), which as of
20 Dec 2026 was not confirmed to charge ₹3,000 (it may still say ₹1,800); the Events sheet row whose Page is
`vision-boarding-2027` (or `12-12`) overrides it with its Offline Link, Online Link or Link.
The page tells buyers to wait on the payment page to join the WhatsApp group, i.e. the
Razorpay page's own success redirect; there is no `products.js` entry for it.

**`energy-meditation.html`** (`/energy-meditation`) is the monthly in-person energy
meditation series in Chembur that starts in January 2027 (photo: `images/events/energy-meditation-group.webp`, Devika leading a group, chosen from her own photos on 24 Dec 2026) (a different theme each month,
science and spirituality, the theta brainwave state). It holds the next session: first,
"Chakra Balancing, Healing and Meditation on the New Moon", Fri 8 Jan 2027, 7 to 8 PM,
₹2,400. Update the page for each new month rather than making a new one, so the link stays
the same. Its buttons default to `https://pages.razorpay.com/Chakrabalancing` (given 24 Dec
2026, a payment link, golden rule 1; its amount not confirmed from here); the Events sheet row whose Page is `energy-meditation` overrides that with
its Offline Link, Link or Online Link, and its Price overrides the ₹2,400.

**Guides work the same way.** The Guides sheet has its own optional **Page** column; a
guide row with one links there from the homepage list (the whole row is clickable) and
from `guide.html`, instead of to the generic guide page. `navratri-guide.html`
(`/navratri-guide`) is the one so far, for the paid Navratri download. Unlike Devi
Within it has **no price or payment link written into the page at all**: it reads both
from its Guides sheet row (Price, and Link or File) through the same `guideButton()` the
list uses, so the page, the list and the Razorpay page can only disagree if the sheet
does. Until that row carries `navratri-guide` in its Page column, the page's buttons ask
by email and it shows no price.

`teba-reset.html` (`/teba-reset`) is the free "TEBA Reset" guide (a worksheet plus a guided
meditation Devika recorded), the page she links from Instagram. Its download button reads
the Guides sheet row whose Page is `teba-reset`, through `guideButton()`, taking the File
(or Link) column; until that row has a usable link, the buttons ask by email.

**The download is gated by a short form** (name, email, WhatsApp number, a required consent
box). It posts to `api/leads.js`, which writes the person to a **"Leads" tab** of the same
Bookings Google Sheet through the Apps Script web app (`record_lead` in
`sheets/bookings-webapp.gs`, reusing `BOOKINGS_SHEET_URL` / `BOOKINGS_SHEET_SECRET`). One row
per person per guide (`source`, e.g. `teba-reset`). If the sheet cannot be written, the
person still gets the download and the error is only logged, so the gate never costs a
reader. A 10-digit number with no country code is taken as Indian (+91). The page
remembers a completed form in `localStorage` and skips straight to the download on a
return visit. `privacy.html` describes this collection; keep the two in step. Until
Devika re-pastes the updated `.gs` (as a new version of the existing deployment) and
runs `setup()`, `record_lead` does not exist on her copy and leads are not saved.

## Booking automation

After a Razorpay payment, Razorpay redirects the customer straight to `api/book.js`,
which shows them their Calendly link on the spot. No email carries the customer's booking
link; this replaced an earlier email-based version (which replaced Interakt, too
expensive for what it did) because the redirect page covers the same case for far less
to maintain. Devika books each package's later sessions herself off the Bookings sheet
rather than an automated follow-up.

Three parts, each doing one job:

1. **`api/book.js`** — where every Payment Page's "Redirect URL" setting points, as
   `https://<site>/api/book?p=<product key>` (the keys are in `api/lib/products.js`,
   e.g. `counsel-1-online`). Razorpay appends `razorpay_payment_id` to that URL itself.
   The page looks up the product from `p`, builds the Calendly link, and shows a button —
   a real page rather than an instant bounce, so someone who leaves the tab for their UPI
   app and comes back still finds it there.
2. **`api/webhooks/razorpay.js`** — Razorpay calls this on every captured payment
   (event `payment.captured`). It only records the payment in the Bookings sheet; nothing
   here reaches the customer, so it existing or failing is invisible to them.
3. **`api/webhooks/calendly.js`** — Calendly calls this when someone books
   (`invitee.created`) or cancels (`invitee.canceled`) a slot. A booking updates the
   sheet. A cancellation always updates the sheet, but only sends an email when Devika
   was the one who cancelled (a last-minute conflict on her side) — when a client
   cancels or reschedules themselves, Calendly already emails them, so a second email
   from us would be noise. This is the one email still sent automatically, because it is
   the one case Calendly has no wording of its own for.

**These are Payment Pages, not Payment Links.** They look alike and the distinction is
easy to miss, but it decides which webhook event to listen for. Payment Pages raise
`payment.captured` and never raise `payment_link.paid`. Subscribing to the wrong one fails
silently: nothing errors, the endpoint is simply never called. If payments stop showing up
in the Bookings sheet, check the event subscription in Razorpay before anything else.

**Which offering was bought is worked out from the amount**, both in the webhook and in
`api/book.js`'s `?p=` parameter, because a Payment Page payment carries nothing else that
identifies it. The dashboard displays a "Payment Page Title" and a `pl_...` id against
each payment, but neither is in the webhook payload, and `notes`, `description` and
`invoice_id` all arrive empty. So **every offering must keep a distinct price**. Two
offerings priced the same breaks the webhook silently, recording one under the wrong name.
A price in the `CH` array in `assets/data.js` and the matching `amount` in
`api/lib/products.js` have to be changed together, along with the Razorpay page itself.
An amount matching nothing is recorded and logged rather than guessed at.

**Each Payment Page needs its own Redirect URL set**, pointing `api/book.js` at the right
product — this is a Payment Page setting, separate from the webhook. Mixing up which `p`
goes on which page sends someone to the wrong Calendly event type after they have already
paid.

**In-person counseling (`counsel-1-person`) redirects here too, but shows a WhatsApp
button instead of a Calendly one.** Its Payment Page's Redirect URL needs setting to
`https://<site>/api/book?p=counsel-1-person`, same as any other offering - the difference
is entirely in `api/lib/products.js`: that product has a `whatsapp` number instead of a
`calendlyUrl`, and `api/book.js` checks for that first and shows "Please contact Dr Devika
on WhatsApp at [number] for location and time" with a `wa.me` button when present.

**Every Calendly link carries `utm_source` (the product key) and `utm_content`
(the Razorpay payment id).** Calendly passes both through to its webhook, which is how a
booking is matched back to the exact payment rather than guessed from a name or email the
person may have typed differently. `bookingUrl()` in `api/lib/products.js` builds this,
and every link handed out has to go through it, including the one Devika resends on a
cancellation.

`api/lib/products.js` holds the price, name, Calendly event type URL and session count for
each offering.

**Where bookings are recorded**: a Google Sheet named "Devika website — Bookings", one
"Bookings" tab, written to by an Apps Script Web App
(`sheets/bookings-webapp.gs` — paste it into the sheet's Extensions → Apps Script, deploy
as a Web App, put its `/exec` URL and your chosen shared secret into Vercel as
`BOOKINGS_SHEET_URL` / `BOOKINGS_SHEET_SECRET`, matching the same secret at the top of the
`.gs` file). This is a separate mechanism from `api/_sheet.js`: that one only *reads*
sheets through Google's public gviz endpoint, which cannot write. Devika can open this
sheet any time to see who paid, who is booked, and who still needs a nudge to book their
next package session.

**Environment variables** (`.env.example` lists all of them, set the real values only in
Vercel, never committed):

| Variable | Where it comes from |
|---|---|
| `RAZORPAY_WEBHOOK_SECRET` | Set when creating the webhook in Razorpay → Settings → Webhooks. No Razorpay API key is needed anywhere; the webhook payload carries the customer's name and email already |
| `CALENDLY_WEBHOOK_SIGNING_KEY` | Returned once when the webhook subscription is created via Calendly's API (most plans have no dashboard toggle for this — it is a one-off API call) |
| `HOST_EMAIL` | Devika's own email, used to tell "client rescheduled" apart from "Devika cancelled" |
| `RESEND_API_KEY` / `EMAIL_FROM` | resend.com — used only for the reschedule email above; `EMAIL_FROM` needs a domain verified there before it can send to real customers |
| `BOOKINGS_SHEET_URL` / `BOOKINGS_SHEET_SECRET` | From deploying `sheets/bookings-webapp.gs`, see above |

**Known gap**: `api/lib/products.js` has placeholder Calendly URLs (`REPLACE_ME`) until
the real Calendly event types exist and their booking page URLs are dropped in.

## Meditation Club membership (who's paid, who hasn't)

**Enrolment window (since 22 Dec 2026)**: Devika takes Meditation Club payments only on the
1st and 2nd of each month, India time, and deactivates the Monthly and Gift Razorpay pages
the rest of the month. `assets/club.js` handles this by date, every month, with nothing to
change: on other days every Meditation Club payment button (homepage picker options marked
`club:"join"`/`club:"gift"` in `assets/data.js`, and `a[data-club]` on `meditation-club.html`
and `gift-meditation.html`) becomes a "Message me to join/gift" WhatsApp button with her email
offered beside it, and on the 1st and 2nd it goes back to its Razorpay link. The site switching
back does not reactivate the Razorpay pages; she does that herself. **Auto-renew was removed
from the site the same day**: `meditation-annual` stays in `products.js` and the webhook so any
subscription already running is still recorded, and the policy pages say it is no longer
offered to new members.

The Meditation Club (the `meditation-club`/"crown" chapter) is a membership, not a booked session -
`meditation-monthly` and `meditation-annual` in `api/lib/products.js` have no Calendly
event, same as the guides. **The two plans are priced identically on purpose** (both
₹1,198), which breaks the usual "every offering needs a distinct price" rule - see below
for how the webhook copes.

Both plans send the customer to join the Meditation Club's WhatsApp *group* after paying,
rather than book anything - via a `whatsappGroup` invite link on each product in
`products.js` that `api/book.js` checks for before its usual Calendly/email logic (same
pattern as `counsel-1-person`'s `whatsapp` field, see the "Booking automation" section
above). Each Payment Page's Redirect URL needs setting in Razorpay accordingly
(unconfirmed whether that's been done for either yet):

- **"Monthly" is the try-it plan**: one Payment Page payment, ₹1,198, covers one month,
  nothing auto-renews - live at `https://rzp.io/rzp/TxHHo7r`, wired into the picker's
  `monthly` entry in `assets/data.js`. Redirect URL:
  `https://<site>/api/book?p=meditation-monthly`.
- **"Annual" (labelled "Auto-renew" on the site, since it has no 12-month term) is the
  commit plan**: a real Razorpay **Subscription** (auto-charged, cancel
  anytime), live at `https://rzp.io/rzp/RNKAxkAi` since 30 Sep 2026, wired into the
  picker's `annual` entry. It replaced `ZKpaUoT`, which had started showing an error on
  Razorpay. If a subscription link breaks again, check whether it was a single-customer
  Subscription Link rather than a reusable Subscription Button.
  It charges the same ₹1,198 every ~30 days on its own. Redirect URL:
  `https://<site>/api/book?p=meditation-annual`.

- **"Gift a month" is a one-month gift voucher**, also ₹1,198 (Devika's choice, though it
  collides with Monthly), valid 3 months from purchase, the recipient's month starting when
  they join. It is a third option on the homepage picker (`gift`, with `label:"Gift a month"`)
  and a third plan card (`#gift`) on `meditation-club.html`. Both buttons go to its
  Payment Page, `https://rzp.io/rzp/Giftmeditation` (a payment link, golden rule 1). That Payment
  Page's Redirect URL must be `https://<site>/api/book?p=meditation-gift`: `api/book.js` sees
  `product.gift`, calls `mark_gift` on the Bookings sheet with the Razorpay payment id, and
  302s to `/gift-voucher?code=<payment id>`. `gift-voucher.html` (noindex, and disallowed
  in `robots.txt`) has two modes. **Buyer** (`?code=`): type who it is for, who it is from and
  a message; the voucher is drawn on a canvas; "Send the gift" shares the PNG with a link to
  the same page in **recipient** mode (`?r=1&code=&d=<purchase date>&to=&from=&msg=`), which
  says "you've been gifted an experience", shows the voucher and has a **Join the WhatsApp
  group** button (the same invite as the paid plans in `products.js`). So recipients join
  directly, without messaging Devika (her choice, 18 Dec 2026). The trade-off: anyone with a
  gift link can join, and the 3-month validity is printed, not enforced; resetting the
  group's invite link in WhatsApp cuts off every outstanding gift link, so if that link
  changes, update it here, in `products.js` and in the page. The payment id is on the
  voucher only as a reference. Because the amount says Monthly, the webhook
  first files a gift as `meditation-monthly`; `mark_gift` rewrites that row to
  `reference_id` `meditation-gift`, status `gift`, no `paid_through`, and `upsertPayment_`
  keeps it a gift whichever arrives first. `checkMemberships()` skips gift rows, so a buyer
  is never reported lapsed for a voucher. **`gift-meditation.html` (`/gift-meditation`)** is
  the shareable page that sells the gift (its own Giftmeditation buttons, linked from the
  Meditation Club page's "Or gift a month" line). Recipients' own months are not tracked
  automatically.

**Why amount-matching can't tell them apart, and what does instead**: a subscription
charge's webhook payload carries a `subscription` entity alongside `payment`; a one-time
Payment Page payment never has one. `api/webhooks/razorpay.js` checks for that first -
if present, the payment is `meditation-annual` regardless of amount; only if absent does
it fall back to the normal `productForAmount` lookup, which is what actually catches
`meditation-monthly`. If a second subscription product is ever added, this needs to
start matching on `event.payload.subscription.entity.plan_id` instead of assuming there's
only one - see the comment in that file.

**Tracking who's lapsed**: every membership payment gets a `paid_through` date stamped
by the webhook (`paid_at` + 30 days, for both plans - see `product.membership.durationDays`
in `products.js`), written to a `paid_through` column in the Bookings sheet.
`checkMemberships()` in `sheets/bookings-webapp.gs` runs every morning and looks at each
member's most recent Meditation Club row by email. It emails Devika (`NOTIFY_EMAIL`) a
list of Monthly members whose month ends within 3 days, and of anyone lapsed (3-day grace,
since an auto-renew charge can land 31 days after the last), each with a `wa.me` link that
opens a ready-written reminder; lapsed rows also go red. `reminder_sent` /
`lapse_notified` columns stop the same person being emailed twice per payment. Auto-renew
members get no "due" reminder: if their charge fails, no new row arrives and they lapse.

Scheduling: run `setupDailyCheck()` once from the Apps Script editor. It must be a public
function (no trailing underscore): Apps Script hides `_` functions from the Run menu and the
Triggers screen, which is why the old instruction to schedule `flagLapsedMembers_` by hand
could never be followed. That name is kept as an alias so an existing trigger still works.

What Devika has to do for this to work, since none of it is something a code change can
reach:

1. Get payments into the Bookings sheet at all: the Razorpay webhook (payment.captured to
   `/api/webhooks/razorpay`) and `RAZORPAY_WEBHOOK_SECRET` in Vercel. As of 30 Sep 2026 the
   sheet had received no real payments, so this is the first blocker.
2. Re-paste `sheets/bookings-webapp.gs` into the sheet's Apps Script, **keeping her existing
   SHARED_SECRET** (Deploy -> Manage deployments -> pencil -> Version "New version", **not**
   "New deployment", which changes the URL), then run `setupDailyCheck()` once. The script
   adds any missing headers (`paid_through`, `reminder_sent`, `lapse_notified`) itself.

## Search engines

- **Title and description** in `index.html`'s `<head>` carry her location (Mumbai) and
  core terms, plus "online worldwide". Her real online-client locations (India, Dubai, UK, US, Germany, Australia) are in the JSON-LD `areaServed` and descriptions; only list places she actually has clients, or Google treats it as spam. The fuller list of topics she wants to be found for lives in the JSON-LD
  `knowsAbout`, not stuffed into the title.
- **JSON-LD**: `#ld-org` in `index.html` describes her (Person, with credentials) and the
  practice (ProfessionalService, Mumbai). `assets/site.js` appends an `OfferCatalog` built
  from `CH`, so offering names are never written twice. It deliberately has **no prices**,
  so it can never disagree with Razorpay.
- **`robots.txt`** blocks only `/api/book` (post-payment pages holding WhatsApp group
  invites and booking links) and `/api/webhooks/`. The rest of `/api/` must stay crawlable:
  the homepage fetches its events, guides and reviews from there, and Google's renderer
  needs them too.
- **`sitemap.xml` is hand-maintained.** Add a line when a page is added, and fix the
  `/offering?o=` line if an offering's title changes, since its slug comes from the title.
- **Known limit**: the chapters, events, guides and reviews are rendered by JavaScript.
  Google runs it; AI crawlers (ChatGPT, Claude, Perplexity) generally don't, so to them
  the homepage shows only its static sections, and `offering.html`, `event.html` and
  `guide.html` look nearly empty. The hand-built pages (`devi-within.html`,
  `navratri-guide.html`) are fine.

## Images

Source photos are HEIC or large JPEG. They are converted to 1200x1500 WebP before being
committed. Do not commit HEIC files, browsers other than Safari will not display them.

### The duotone

Photos are full colour on disk and toned in CSS, not baked. Two layers do it:
the image is desaturated with a `filter`, then `.shot::before` lays the hue over it with
`mix-blend-mode:color`, which keeps the photo's luminance and takes only colour from the
overlay. A `.warm` span adds a little soft-light warmth back so faces do not go grey.

`--tint` defaults to `var(--accent)`, so each photo is toned to its own chapter colour:
rose on the solar plexus, olive on the throat, and so on. That is what the original
artifact did, and it is why the images sit against their backgrounds rather than on top
of them. Changing a chapter's accent in `CH` retones its photo automatically.

Tune the strength with `--tint-mix` on `.shot`. It is deliberately below the point where
the hue reads as saturated; the reference images were dusty, not pink. The crown chapter
overrides it and lifts the brightness, because it sits on a cream ground.

The `contrast(.72) brightness(.82)` on `.shot img` is not a guess. The original images sat
in a tonal range of roughly 30 to 170 with about half the contrast of a straight
photograph, which is what makes them read as faded. Ours run the full 0 to 255, so those
two numbers were solved to map one onto the other. If you change them, change them
together, or the images stop matching each other across chapters.

Keeping this in CSS rather than in the files means the tone can be changed without
reprocessing anything, and the originals stay untouched. Note the stacking order inside
`.shot`: image, then the two tint layers, then `::after` which is the reveal curtain at
`z-index:2`. Anything new goes below that or the reveal breaks.

## Checking your work

There is no test suite. Run a local server and look at the page:

```bash
python3 -m http.server 4321
```

Then check the browser console is clean, the six chapters render, the picker still
produces the two correct prices and links, and the Gallery and Reviews sections render.

## Known gaps

- The guides are placeholder rows.
- The terms, privacy, refunds and delivery pages were completed on 2 Oct 2026 with
  Devika's answers. Razorpay requires them, so keep them current when an offering, price
  or way of delivering changes.
- Devi Within's payment links (offline `rzp.io/rzp/Deviwithin`, online
  `rzp.io/rzp/aaPtUAqy`) are hard-coded in `devi-within.html` as the buttons' defaults,
  but a value in its Events sheet row's Offline Link / Online Link overrides them, and
  the homepage's buttons read only the sheet. So the sheet and the page can disagree:
  if a link changes, change it in both or clear the sheet cells.

## Caching

`vercel.json` sets `must-revalidate` on `assets/` and `content/` so a deploy is picked up
immediately, and a long immutable cache on `images/`. If you rename or re-crop a photo,
give it a new filename rather than overwriting, or returning visitors keep the old one.

Locally, `python3 -m http.server` sends no cache headers and browsers hold on to
`styles.css` and `site.js`. If an edit does not seem to appear, hard reload.
