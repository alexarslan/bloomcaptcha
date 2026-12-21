# BloomCaptcha

A plant grows as your visitor holds a button. A separate [ALTCHA](https://github.com/altcha-org/altcha-lib) proof-of-work challenge runs in the browser. Your Next.js server verifies the proof before processing the form.

**Early release by Blooming Brands.** Proof of work adds a cost to automation. A bot can still solve it. Keep server validation and rate limits on both your challenge and submission routes.

[Install](#install-from-github) · [Form setup](#connect-a-form) · [Props](#component-reference) · [Disable submit](#disable-submit-until-the-check-is-ready) · [Callbacks](#callbacks-and-custom-submission) · [All combinations](#variant-and-mode-combinations) · [Server API](#server-api) · [Troubleshooting](#troubleshooting) · [Deployment](#deployment-limits)

## Install from GitHub

Run in the Next.js project root, beside `package.json`. Use Node 20+ compatible with your Next.js release, React 18+, and HTTPS or localhost. The scoped package is installed directly from this repository. No npm registry release is required.

```sh
npm install github:alexarslan/bloomcaptcha#v0.1.2
npx --no-install bloomcaptcha init
```

> [!IMPORTANT]
> **Remember to keep `verifyBloomCaptcha()` in your backend submission handler.** The installer creates a route that issues challenges. It leaves your existing form handler unchanged. Even with `disableSubmit` and `onVerify`, a request can reach your backend directly. Await verification and reject failures before sending email, saving data or calling a webhook.
>
> Choose the example that matches your handler — [Server Action](#connect-a-form), [App Router POST](#app-router-route-handler), [Pages Router POST](#pages-router-api-handler) or [JSON POST](#json-submissions).

**Upgrading from 0.1.1?** Run only the install command and restart Next.js. Keep your existing route and secret. Add `disableSubmit` to opt in.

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
      <BloomCaptcha variant="seed" mode="hold" theme="auto" disableSubmit />
      <button type="submit">Send message</button>
    </form>
  )
}
```

For a Route Handler, pass `await request.formData()` to the verifier. For a Pages Router API handler receiving a URL-encoded form, pass `req.body.bloomcaptcha` as a string. Reject missing or invalid proof before processing the request. Keep the server import out of client components.

Use one widget per form. For a custom JavaScript submit handler, respect `event.defaultPrevented` and capture the FormData synchronously before awaiting anything. If you submit too early, wait until the check completes and submit again.

## Component reference

All eight props are optional. Values are case-sensitive. These two examples are equivalent. Pick one per form.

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
| `disableSubmit` | `boolean` | `false` | Disable submit controls until a proof is ready |
| `onVerify` | `() => void` | unset | Notify the form when a proof is ready |
| `onExpire` | `(reason) => void` | unset | Clear readiness when the proof is removed |
| `onError` | `(error: Error) => void` | unset | Report a client check failure |

### Disable submit until the check is ready

For a standard form, add `disableSubmit` to the widget and keep your existing submit button. No callback or client-side state is required.

```tsx
<form action="/api/contact" method="post">
  <input type="email" name="email" required />
  <BloomCaptcha disableSubmit />
  <button type="submit">Send message</button>
</form>
```

**Backend step required.** In `/api/contact`, call `await verifyBloomCaptcha(...)` once per submission. See the [App Router](#app-router-route-handler) and [Pages Router](#pages-router-api-handler) examples below.

After React mounts the widget, it disables submit controls inside the same form until a proof is ready. This covers submit buttons (including buttons with no explicit type), submit inputs and image inputs, including controls added later. Use `type="button"` on unrelated buttons. External buttons linked with the HTML `form` attribute are outside the observer's scope.

BloomCaptcha releases only the buttons it disabled. Existing disabled controls remain disabled, and native validation such as `required` still runs. If your form already owns a complex disabled state, use the controlled example below. To start disabled even before hydration, render the button with `disabled={!ready}` in your own component.

Without `disableSubmit`, buttons retain their normal appearance. Either way, after mount BloomCaptcha calls `preventDefault()` on an early submit event. Use `form.requestSubmit()` for programmatic submissions. Direct `form.submit()` and independent requests bypass the submit event. **Always call the server verifier before sending email or writing data.**

### Callbacks and custom submission

Callbacks require a Client Component in the App Router. Use them for UI state, feedback and integration with existing validation.

| Callback | When it runs |
| --- | --- |
| `onVerify()` | Once when the hidden proof is ready. It takes no arguments. The server has not accepted the proof yet. |
| `onExpire(reason)` | When a ready proof is cleared. The reason is `"timeout"`, `"reset"`, `"submit"` or `"unmount"`. Changing variant, mode or endpoint remounts the widget. |
| `onError(error)` | When challenge retrieval or solving fails. The argument is an Error. Handle server rejections separately in your submit handler. |

Releasing a hold early does not fire an error. A submit event with a ready proof schedules a reset even if your own handler prevents navigation. Capture the form data before the first `await`. Automatic mode starts a fresh check after a submission or form reset if the widget stays mounted.

The example below combines readiness with a pending request and a required email field. It uses the [App Router route handler](#app-router-route-handler) below. The button's state is controlled by React, so leave `disableSubmit` off.

```tsx
'use client'

import { useState, type FormEvent } from 'react'
import { BloomCaptcha } from '@bloomingbrands/bloomcaptcha'

export default function ContactForm() {
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    if (event.defaultPrevented) return
    event.preventDefault()
    if (!ready || sending) return

    const body = new FormData(event.currentTarget)
    setSending(true)
    setMessage('')
    try {
      const response = await fetch('/api/contact', { method: 'POST', body })
      setMessage(response.ok ? 'Request accepted.' : 'Please verify again and retry.')
    } catch {
      setMessage('Connection failed. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label>Email <input type="email" name="email" required /></label>
      <BloomCaptcha
        variant="seed"
        mode="hold"
        onVerify={() => { setReady(true); setMessage('') }}
        onExpire={(reason) => {
          setReady(false)
          if (reason === 'timeout') setMessage('Please verify again.')
        }}
        onError={() => {
          setReady(false)
          setMessage('Check failed. Please retry.')
        }}
      />
      <button type="submit" disabled={!ready || sending}>
        {sending ? 'Sending…' : 'Send message'}
      </button>
      <p role="status">{message}</p>
    </form>
  )
}
```

For React Hook Form or another library that runs asynchronous validation, capture `new FormData(event.currentTarget)` synchronously in the outer submit handler before calling the library's handler. Pass the captured proof with the validated fields. The hidden field is named `bloomcaptcha` and may be absent from a library's registered values. A validation failure after the submit event requires another check.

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

Version 0.1.2 accepts the eight documented props. For spacing or width, wrap the component in a styled container. It does not forward `className`, `style`, `name` or arbitrary attributes. There are no configurable durations, custom labels, or color props in this release.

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
  // Validate the fields and run your existing email or database code here.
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
  // Validate the fields and run your existing email or database code here.
  return res.json({ ok: true })
}
```

### JSON submissions

If your existing form sends JSON, include the hidden proof string in the body. This example uses a React Client Component's submit handler. Attach it with `<form onSubmit={submit}>` and place `<BloomCaptcha disableSubmit />` inside the form.

```tsx
import type { FormEvent } from 'react'

async function submit(event: FormEvent<HTMLFormElement>) {
  if (event.defaultPrevented) return
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: data.get('email'),
      bloomcaptcha: data.get('bloomcaptcha'),
    }),
  })
  if (!response.ok) {
    // Show a retry message in your form.
    return
  }
}
```

Use this JSON handler in `app/api/contact/route.ts` instead of the FormData handler above. Pass the raw proof string to the verifier.

```ts
import { verifyBloomCaptcha } from '@bloomingbrands/bloomcaptcha/server'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const proof = body?.bloomcaptcha
  if (typeof proof !== 'string' || !(await verifyBloomCaptcha(proof))) {
    return Response.json({ error: 'Please verify again.' }, { status: 403 })
  }

  // Validate body.email and run your existing email or database code here.
  return Response.json({ ok: true })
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

Run `npm ci` and `npm test` in this repo to exercise the verifier. For local installation, run `npm pack`, then in the target project run `npm install /absolute/path/to/bloomingbrands-bloomcaptcha-0.1.2.tgz` followed by the same init command.
