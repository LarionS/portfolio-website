# Practice website inquiries

The small Worker for the therapist showcase handles only HTTPS POST requests at
`playframe.studio/therapists/contact`. The twelve English and Hebrew practice pages
use it. The Playframe landing and studio pages keep their own email links.

The Pages build publishes the interface. Deploy changes to this Worker separately
with Wrangler 4 from the repository root, using the existing Cloudflare account
that owns playframe.studio. Run `npm test` first. Inspect the exact route, rate
limits and sender restrictions before deploying.

```sh
npx wrangler@4 deploy --config workers/practice-contact/wrangler.jsonc --dry-run
npx wrangler@4 deploy --config workers/practice-contact/wrangler.jsonc
```

The binding restricts both sender and destination. Cloudflare Email Sending uses
the dedicated `forms.playframe.studio` subdomain and delivers to Larion's verified
Zoho address. Keep the root domain's existing Zoho records and inbound routing
unchanged. No SMTP password, API key or browser credential is required.

The handler sends plain text and never writes the submission to storage or logs.
Rate counters are per Cloudflare location. A 202 response indicates acceptance by
the provider. Check the intended Zoho inbox separately when verifying delivery.
Keep tests synthetic and clearly labeled. Never use personal care details.
