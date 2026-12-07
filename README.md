# Moving sale

A one-page garage-sale site. Viewers browse photos and tap **WhatsApp**, **Text** or **Email**
to contact you; the message already names the item. You add items from your phone at `/admin`.

- Free hosting on GitHub Pages: `https://<username>.github.io/moving-sale/`
- The admin page (Sveltia CMS) shrinks each photo and re-saves it as WebP **in your browser before upload**,
  which removes Exif metadata including GPS location.
- The page asks search engines not to index it, so share the link directly.
- The repository is public (free GitHub Pages requires it). Everything in it is also on the website anyway.

## Signing in to /admin (once per phone/browser)

1. On GitHub (signed in as the sale account): *Settings → Developer settings → Personal access tokens →
   Fine-grained tokens → Generate new token*.
   - Repository access: **Only select repositories → moving-sale**
   - Permissions → Repository permissions → **Contents: Read and write**
   - Expiration: a date after your sale ends.
2. Copy the token (it starts `github_pat_`).
3. Open `https://<username>.github.io/moving-sale/admin/` → **Sign In Using Access Token** → paste. (Ignore "Sign In with GitHub"; it needs extra setup we skipped.)
   Treat the token like a password; it's stored only in that browser.

## Adding an item from your phone

1. Open `/admin` (add it to your home screen for one-tap access).
2. *Items for sale* → **Add item** → name, photos, price, condition, size, description.
3. **Save**. The site updates in about 1–2 minutes (see the repo's *Actions* tab).

Mark something **Reserved** or **Sold** with the Status dropdown. Sold items drop off the
default view but stay under *Everything (incl. sold)*.

Each item has its own link (tap it, then copy the address bar) for sharing in group chats.

## First-time setup checklist

- *Sale settings*: area (suburb only, not your address), deadline, WhatsApp / text / email.
  Leave any contact empty to hide that button.
- Delete the three `EXAMPLE` items.

## Good to know

- **Only upload photos through /admin.** Photos added any other way (e.g. GitHub's website) keep
  their location data in the public repo, even though the published copy is cleaned.
- Your phone number/email will be visible on the page. Use a spare number or a sale-only email if you prefer.
- When the sale is over: delete the repository, or *Settings → Pages → Unpublish*.
