# Cloudflare deployment

This website is built as static pages plus a small Cloudflare Worker for the AI chat endpoint. The AI binding keeps provider credentials out of the browser and does not use the family computer.

## Build and deploy

From the repository root:

```sh
pnpm --filter @workspace/authentic-air-heat run build:cloudflare
cd artifacts/authentic-air-heat
pnpm exec wrangler login
pnpm exec wrangler deploy
```

The Wrangler configuration bundles `dist/public` as static assets, routes `/api/chat` to the Worker, and binds Cloudflare Workers AI. Attach `authenticairandheat.com` (and optionally `www.authenticairandheat.com`) to this Worker in Cloudflare after deployment.

## AI setup and cost controls

The Worker uses the Cloudflare Workers AI binding named `AI`; there is no API key in the site. Cloudflare must have Workers AI enabled for the account. Model inference is billed by usage, and Cloudflare notes that local Wrangler inference also counts as usage. The Worker caps message size and answer length and applies an approximate per-IP limit of eight requests per minute. Cloudflare documents that this limit is approximate and local to each edge location. Review current model pricing before enabling the chat for the public.

- [Workers AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/)
- [Current model catalog and pricing](https://developers.cloudflare.com/workers-ai/models/)
- [Worker rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

## Domain and SEO

The static build uses `https://authenticairandheat.com` as the canonical origin and writes absolute URLs into the sitemap. If the primary domain changes, set `SITE_ORIGIN` before building and update the sitemap and canonical URLs accordingly.
