# BloomCaptcha

A plant grows as your visitor holds a button. A separate [ALTCHA](https://github.com/altcha-org/altcha-lib) proof-of-work challenge runs in the browser. Your Next.js server verifies the proof before processing the form.

**Early release by Blooming Brands.** Proof of work adds a cost to automation. A bot can still solve it. Keep server validation and rate limits on both your challenge and submission routes.

## Install from GitHub

Run in the Next.js project root, beside `package.json`. Use Node 20+ compatible with your Next.js release, React 18+, and HTTPS or localhost. The scoped package is installed directly from this repository. No npm registry release is required.

```sh
npm install github:alexarslan/bloomcaptcha#v0.1.0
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

## Options

| Prop | Default | Choices |
| --- | --- | --- |
| `variant` | `seed` | `seed` sprouts, `flower` opens, `checkbox` uses a checkbox-style button, `invisible` hides once ready |
| `mode` | `hold` | `hold` grows while pressed, `tap` starts on click, `auto` starts on mount and form reset |
| `theme` | `auto` | `light`, `dark`, or `auto` to follow the device color scheme |
| `endpoint` | `/api/bloomcaptcha` | Override for a Next.js base path or a custom challenge route |

Hold is an interaction mode. Seed takes 1.8 seconds and flower takes 1.2 seconds. Releasing early resets the artwork. Keyboard activation and **Use a single tap** also work. The sun follows the plant's growth unless reduced motion is enabled. Solving the proof may take longer than the animation.

Checkbox defaults to tap even with hold mode. Invisible always starts automatically and shows progress or retry controls when needed. Automatic mode uses processing power before the visitor interacts.

```tsx
<BloomCaptcha variant="flower" mode="tap" theme="dark" />
<BloomCaptcha variant="checkbox" theme="light" />
<BloomCaptcha variant="invisible" />
```

## Deployment limits

- Challenges last three minutes. The widget clears a prepared proof after 150 seconds or submission. Each successful verification consumes the proof.
- The default replay cache is local to a single Node process and resets on restart. **For serverless, clustered or multi-region deployments, supply shared storage before relying on replay protection.** Pass a second argument to `verifyBloomCaptcha(data, consume)`. The callback `consume(nonce, expiresAtMs)` must atomically insert a previously unseen nonce until that absolute Unix timestamp in milliseconds and return true only for the first insert. Fail closed on storage errors.
- Challenges are shared across forms using the same secret. They do not establish identity, bind a session or replace CSRF protection. The CLI does not configure a rate limiter.
- Tested with Next.js 16.5.1 App Router on localhost. Pages Router support is provided by the installer but has less test coverage. Static-only hosting needs a separate backend.

## Playground and development

Open [index.html](./index.html) locally for the **simulated** form and artwork. The HTML demo does not use the package or send data. The React component above uses the real challenge route.

Run `npm ci` and `npm test` in this repo to exercise the verifier. For local installation, run `npm pack`, then in the target project run `npm install /absolute/path/to/bloomingbrands-bloomcaptcha-0.1.0.tgz` followed by the same init command.
