# demos-worker

Cloudflare Worker that serves the templates' live demos. Each demo has a
subdomain of its own under the `DEMO_DOMAIN` in `wrangler.toml`, named by the
template's slug, and its files are the folder of that name in a private R2
bucket, `bestax-template-demos`. A new template needs no setup here: once
`.github/workflows/template-previews.yml` copies its build to the bucket, its
address answers.

It behaves as Cloudflare Pages, which served the demos before (#3178), does
for a single-page app: a folder is its `index.html`, and a page the build has
no file for gets the app, so a router's address can be opened or reloaded. A
missing script or picture is a 404. Every answer carries
`X-Robots-Tag: noindex`, and reads go through the edge's cache.

## Setup in Cloudflare

Made by hand once, in the dashboard:

- The R2 bucket, with no custom domain and its `r2.dev` address off.
- A proxied wildcard DNS record on the bestax.io zone for the demos'
  subdomains, `AAAA` to `100::`, Cloudflare's address for a host with no
  server behind it.
- An edge certificate that covers the wildcard. The zone's own certificate
  covers one level under bestax.io and no deeper.

The route is in `wrangler.toml`. It names the demos' subdomains alone, so it
never sees a request for bestax.io or its other hosts.

## Deploy

`.github/workflows/deploy-worker.yml` deploys it on each push to `main` that
touches `demos-worker/**`, beside telemetry-worker and with the same token, so
a merged change ships at once. Changing `DEMO_DOMAIN` means the constant in
`scripts/lib/template-demos.mjs`, the route and variable here, the workflow's
egress list, and the DNS record and certificate.

Every file a demo loads is one Worker request, cached or not, and the free
plan's daily allowance is shared by every Worker in the account.
