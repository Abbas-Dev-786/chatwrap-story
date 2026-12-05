# Gift delivery: send, share, print and unwrap

## What the creator gets on the "It's wrapped." screen
1. **Send on WhatsApp** — opens WhatsApp with the gift message and link already written; they just pick the person.
2. **Share** — on phones, opens the normal share sheet (Instagram, Messages, Telegram, email…). On computers where that isn't available, the button copies the message instead.
3. **Gift card (PDF)** — a printable, scrapbook-style card: "To / From", their note, a QR code to the wrap, and the link written out. Download it to print, or send the PDF itself in any chat. A QR code is also shown on screen to scan in person.
4. The copy-link and private manage-link boxes stay as they are.

The same send/share/card buttons also appear on the manage page, so the creator can give it again later.

## What the person receiving it sees: the unwrap page
- Opening the link first shows a wrapped present on the scrapbook board: washi tape, the "To / From" tag and the note, with an "Open your gift" button.
- Tapping it plays a short unwrap animation (tape peels, paper opens), then the story starts.
- Calmer motion for people who turn animations off; anyone opening it again can skip straight in.
- The example wrap and the creator's preview show the same unwrap so it can be tested before sending.

## Privacy
- The card, QR code and messages only use the link and the approved, name-hidden To/From/note. Nothing from the raw chat.
- The PDF and QR code are made in the browser; nothing new is stored on the server.

## Technical details
- `Done` in `src/routes/create.tsx` and `src/routes/manage.$slug.tsx` get a shared `GiftActions` component.
- WhatsApp: `https://wa.me/?text=` + encodeURIComponent(message). Share: `navigator.share({ title, text, url })` when available, otherwise clipboard.
- QR: the `qrcode` package (SVG/canvas, client-only). PDF: `jspdf` imported dynamically on click so it doesn't slow down the first page load; A6 card layout with embedded fonts as images and theme colors.
- Unwrap: an `UnwrapIntro` screen in front of `WrapPlayer`, using the existing gift data (`to`/`from`/`note`); works with older wraps that have no tag. Keyboard and screen-reader friendly, with a reduced-motion version.
- Tests: share-message/WhatsApp link building and that PDF/QR inputs include only published fields.
- Netlify: needs a redeploy before the Dec 7 submission and then a deploy freeze.
