# Indra Clothing website

## Run in VS Code
1. Extract the ZIP, then File > Open Folder > `indra-clothing`.
2. Terminal > New Terminal, run `python -m http.server 8000` (Mac/Linux: `python3`).
3. Open http://localhost:8000 . Stop with Ctrl+C.

## Before going live
- `config.js`: add the client's WhatsApp number and site address.
- `products.js`: replace the sample items, prices, sizes and text. Put photos in `images/` (keep originals in `originals/`; compress to about 1200px wide first).
- `store/app.js`: replace the sample About and Shipping text.
- Product artwork is illustrated placeholder art (.svg). Replace it with real photos (4:5), named as in images/PHOTO-NAMES.txt.

## Deploy to Cloudflare Workers
`python sync.py` then `npx wrangler deploy` (needs Node.js and a Cloudflare login).
Run `sync.py` again after every edit.

## Adding photos
See images/PHOTO-NAMES.txt. No code change is needed for the listed items.
