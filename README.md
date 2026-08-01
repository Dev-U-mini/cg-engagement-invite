# Christina & Gayos — Engagement Invitation

Luxury single-page invitation microsite. Static frontend (Vercel `public/`) + one
serverless function for the wishes wall (Upstash Redis).

## Structure
```
api/wishes.js        # unchanged — GET/POST wishes via Upstash
public/
  index.html
  styles.css
  script.js
  og-image.png
  assets/
    monogram.svg
    divider.svg
    floral-corner.svg
```

## Deploy
Requires the existing Vercel env vars:
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.

```bash
git add .
git commit -m "Luxury redesign"
git push
```
