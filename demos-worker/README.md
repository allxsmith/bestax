# demos-worker

Cloudflare Worker that gives the templates' live demos their bestax.io
addresses (#3178). Each demo is a branch of the Pages project `bestax-demos`,
named by the template's slug, and the Worker answers `<slug>` under the
`DEMO_DOMAIN` in `wrangler.toml` with what that branch serves. Pages takes no
wildcard custom domain, which is why there is a Worker at all. A new template
needs no setup here: once `.github/workflows/template-previews.yml` deploys its
branch, its address answers.

Pages decides every answer. The Worker adds three things: it keeps
`X-Robots-Tag: noindex` on every one, points a redirect at the address the
visitor is on, and lets a browser keep a file named by its content's hash.

## What it can cost

Nothing past the plans the account already has, while the account is on the
Workers Free plan. A Worker there has a daily request allowance, shared by
every Worker in the account, and stops answering until midnight UTC once it is
spent rather than charging. The Worker's own reads of Pages aren't billed, and
Pages serves static files free. Every file a demo loads is one request. Keep
it that way: a binding to something billed by use, such as an R2 bucket, has no
such stop, and neither has a move to Workers Paid.

## Setup in Cloudflare

Made by hand once, in the dashboard, on the bestax.io zone:

- A proxied wildcard DNS record for the demos' subdomains, `AAAA` to `100::`,
  Cloudflare's address for a host with no server behind it.
- An edge certificate that covers the wildcard. The zone's own certificate
  covers one level under bestax.io and no deeper.

The route is in `wrangler.toml`. It names the demos' subdomains alone, so it
never sees a request for bestax.io or its other hosts.

## Deploy

`.github/workflows/deploy-worker.yml` deploys it on each push to `main` that
touches `demos-worker/**`, beside telemetry-worker and with the same token, so
a merged change ships at once. Changing `DEMO_DOMAIN` means the constant in
`scripts/lib/template-demos.mjs`, the route and variable here, and the DNS
record and certificate.
