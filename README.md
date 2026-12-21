# BloomCaptcha

A plant grows as your visitor holds a button. A separate [ALTCHA](https://github.com/altcha-org/altcha-lib) proof-of-work challenge runs in the browser. Your Next.js server verifies the proof before processing the form.

**Early release by Blooming Brands.** Proof of work adds a cost to automation. A bot can still solve it. Keep server validation and rate limits on both your challenge and submission routes.

[Install](#install-from-github) · [Form setup](#connect-a-form) · [Props](#component-reference) · [All combinations](#variant-and-mode-combinations) · [Server API](#server-api) · [Troubleshooting](#troubleshooting) · [Deployment](#deployment-limits)

## Install from GitHub

Run in the Next.js project root, beside `package.json`. Use Node 20+ compatible with your Next.js release, React 18+, and HTTPS or localhost. The scoped package is installed directly from this repository. No npm registry release is required.

```sh
npm install github:alexarslan/bloomcaptcha#v0.1.1
npx --no-install bloomcaptcha init
```

The CLI detects `app`, `src/app`, `pages` or `src/pages` in that order. It creates a POST route at `/api/bloomcaptcha` and adds a random `BLOOMCAPTCHA_SECRET` to `.env.local` if absent. It refuses to replace an existing route directory or file. Run it once per project and restart your dev server. For custom page extensions, adjust the generated filename.

Set a private 64-character random hex secret in your deployment environment, consistent across replicas and unique per deployment environment. Never use a `NEXT_PUBLIC_` prefix. Keep `.env.local` out of version control, including if previously tracked.

## Connect a form

For the App Router, place the component inside a form and verify the submitted FormData in a Node.js Server Action. This example stops before any business logic.

```tsx
import { BloomCaptcha } from '@bloomingbrands/bloomcaptcha'
import { verifyBloomCaptcha } from '@bloomingbrands/bloomcaptcha/server'

async function submit(data: FormData) {
  'use server'
  if (!(await verifyBloomCaptcha(data))) {
    throw new Error('Verification failed. Please try again.')
  }
  // Validate the submitted fields and process the message here.
}

export default function Contact() {
  return (
    <form action={submit}>
      <label>Email <input type="email" name="email" required /></label>
      <BloomCaptcha variant="seed" mode="hold" theme="auto" />
      <button type="submit">Send message</button>
    </form>
  )
}
```

For a Route Handler, pass `await request.formData()` to the verifier. For a Pages Router API handler receiving a URL-encoded form, pass `req.body.bloomcaptcha` as a string. Reject missing or invalid proof before processing the request. Keep the server import out of client components.

Use one widget per form. For a custom JavaScript submit handler, respect `event.defaultPrevented` and capture the FormData synchronously before awaiting anything. If you submit too early, wait until the check completes and submit again.

## Component reference

All four props are optional. Values are case-sensitive. These two examples are equivalent. Pick one per form.

```tsx
<BloomCaptcha />

<BloomCaptcha
  variant="seed"
  mode="hold"
  theme="auto"
  endpoint="/api/bloomcaptcha"
/>
```

| Prop | Accepted values | Default | What it controls |
| --- | --- | --- | --- |
| `variant` | `"seed"`, `"flower"`, `"checkbox"`, `"invisible"` | `"seed"` | Artwork and control style |
| `mode` | `"hold"`, `"tap"`, `"auto"` | `"hold"` | How the check starts |
| `theme` | `"light"`, `"dark"`, `"auto"` | `"auto"` | Widget colors |
| `endpoint` | A URL string for the challenge route | `"/api/bloomcaptcha"` | Where the browser requests a challenge |

### Variant and mode combinations

**Hold is a mode.** To reproduce the playground's **Hold to Bloom**, use `variant="flower" mode="hold"`. For the original seed animation, use `variant="seed" mode="hold"`.

| Variant | `hold` (default) | `tap` | `auto` |
| --- | --- | --- | --- |
| `seed` | Hold for 1.8 seconds | One tap starts the 1.8-second growth animation | Starts automatically and shows the grown plant |
| `flower` | Hold for 1.2 seconds | One tap starts the 1.2-second bloom animation | Starts automatically and shows the open flower |
| `checkbox` | Uses tap behavior | One click on the checkbox-style button starts a 450 ms animation | Starts automatically without a click |
| `invisible` | Uses auto behavior | Uses auto behavior | Shows check status until ready, then hides |

These timings describe the artwork. The browser still needs to finish computing the proof. **Ready** means the proof can be submitted. The server makes the acceptance decision.

- **Hold** — Releasing early cancels the attempt. Press Enter or Space on the focused button, or select **Use a single tap**, to finish without holding. The sun moves across the sky during growth. In the seed variant, a brief sunshower waters the sprout during hold and tap animations. Reduced-motion preferences suppress intermediate artwork frames.
- **Tap** — Click or tap once. Releasing the pointer does not cancel the animation.
- **Auto** — Requests a challenge on mount and form reset, using processing power before the visitor interacts. It skips the gradual animation. Invisible always uses this behavior, even though the standalone demo simulates a check on submission.

### Theme

| Value | Behavior |
| --- | --- |
| `light` | Pale background and dark green text |
| `dark` | Deep green background and light text |
| `auto` | Follows the device's `prefers-color-scheme` and responds to changes |

The illustrated landscape and green action button retain their colors. If your app uses its own theme toggle, pass the current `"light"` or `"dark"` value explicitly. Changing only the theme preserves the current proof. Changing the variant, mode or endpoint resets the widget.

### Endpoint

Use the default for a root-level installation. For an app served under `/studio`, include that base path in the URL.

```tsx
<BloomCaptcha variant="flower" mode="tap" theme="dark" endpoint="/studio/api/bloomcaptcha" />
```

The widget sends an empty POST and expects the challenge JSON returned by `issueChallenge()`. Keep this route separate from the handler that processes your form. Changing the prop does not move the route generated by the CLI.

### Example configurations

Choose one of the following inside your form.

```tsx
// The signature seed with the visitor's system colors
<BloomCaptcha />

// Hold to Bloom on a dark page
<BloomCaptcha variant="flower" mode="hold" theme="dark" />

// Seed growth without a sustained press
<BloomCaptcha variant="seed" mode="tap" />

// A familiar button on a light form
<BloomCaptcha variant="checkbox" theme="light" />

// Start immediately and keep the flower visible
<BloomCaptcha variant="flower" mode="auto" />

// Hide the widget once a proof is ready
<BloomCaptcha variant="invisible" />
```

For reusable TypeScript presets, derive the prop type from the installed component.

```tsx
import type { ComponentProps } from 'react'
import { BloomCaptcha } from '@bloomingbrands/bloomcaptcha'

const contactOptions: ComponentProps<typeof BloomCaptcha> = {
  variant: 'seed',
  mode: 'tap',
  theme: 'auto',
}

export function ContactCheck() {
  return <BloomCaptcha {...contactOptions} />
}
```

Version 0.1.1 accepts only the four documented props. For spacing or width, wrap the component in a styled container. It does not forward `className`, `style`, `name` or arbitrary attributes. There are no configurable durations, custom labels, color props or verification callbacks in this release.

## Server API

Import both functions from `@bloomingbrands/bloomcaptcha/server` in server code only.

| Function | Inputs | Result |
| --- | --- | --- |
| `issueChallenge()` | None | Promise resolving to a signed challenge. The CLI-generated POST handler returns it as JSON with caching disabled. |
| `verifyBloomCaptcha(input, consume?)` | FormData or the raw string from the hidden `bloomcaptcha` field, plus an optional replay-store function | `Promise<boolean>`. Returns false for missing, malformed, altered, expired or previously consumed proofs. |

Call the verifier once per submission. If configuration or storage errors throw, stop processing the request. The following examples illustrate the verification step. Add application-specific validation and business logic before returning success.

### App Router route handler

For a form with `method="post" action="/api/contact"`, create `app/api/contact/route.ts` (or the equivalent under `src/`).

```ts
import { verifyBloomCaptcha } from '@bloomingbrands/bloomcaptcha/server'

export async function POST(request: Request) {
  const data = await request.formData()
  if (!(await verifyBloomCaptcha(data))) {
    return Response.json({ error: 'Please verify again.' }, { status: 403 })
  }
  return Response.json({ ok: true })
}
```

### Pages Router API handler

For a standard URL-encoded POST to `/api/contact`, create `pages/api/contact.ts` (or the equivalent under `src/`).

```ts
import type { NextApiRequest, NextApiResponse } from 'next'
import { verifyBloomCaptcha } from '@bloomingbrands/bloomcaptcha/server'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()
  const proof = req.body?.bloomcaptcha
  if (typeof proof !== 'string' || !(await verifyBloomCaptcha(proof))) {
    return res.status(403).json({ error: 'Please verify again.' })
  }
  return res.json({ ok: true })
}
```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| CLI refuses to create a route | Inspect the existing `api/bloomcaptcha` path in the detected router. Keep an existing working route. |
| **Retry check** appears | Inspect the challenge POST in the browser's Network panel. Check HTTPS or localhost, route path, server logs and secret configuration. Restart Next.js after editing `.env.local`. |
| **Refresh check** appears | The prepared proof timed out. Start a new check and submit again. |
| Submit does nothing | Wait for **Ready** or for Invisible to disappear, then submit again. An early submission is prevented and does not resume automatically. |
| Server rejects a ready proof | Check the hidden field, secret consistency, expiration and whether another handler already consumed the proof. |
| The widget stays light in an app's dark mode | Pass `theme="dark"` explicitly if the app theme differs from the operating system. |

## Deployment limits

- Challenges last three minutes. The widget clears a prepared proof after 150 seconds or submission. Each successful verification consumes the proof.
- The default replay cache is local to a single Node process and resets on restart. **For serverless, clustered or multi-region deployments, supply shared storage before relying on replay protection.** Pass a second argument to `verifyBloomCaptcha(data, consume)`. The callback `consume(nonce, expiresAtMs)` must atomically insert a previously unseen nonce until that absolute Unix timestamp in milliseconds and return true only for the first insert. Fail closed on storage errors.
- Challenges are shared across forms using the same secret. They do not establish identity, bind a session or replace CSRF protection. The CLI does not configure a rate limiter.
- Tested with Next.js 16.5.1 App Router on localhost. Pages Router support is provided by the installer but has less test coverage. Static-only hosting needs a separate backend.

## Playground and development

Open [index.html](./index.html) locally for the **simulated** form and artwork. The HTML demo does not use the package or send data. The React component above uses the real challenge route.

Run `npm ci` and `npm test` in this repo to exercise the verifier. For local installation, run `npm pack`, then in the target project run `npm install /absolute/path/to/bloomingbrands-bloomcaptcha-0.1.1.tgz` followed by the same init command.
