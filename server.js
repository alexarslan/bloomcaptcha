import {createChallenge, randomInt, verifySolution} from 'altcha-lib'
import {deriveKey} from 'altcha-lib/algorithms/pbkdf2'

function keys() {
  const secret = process.env.BLOOMCAPTCHA_SECRET
  if (!secret || secret.length < 64) throw Error('Set BLOOMCAPTCHA_SECRET to a random 64-character secret')
  return {deriveKey, hmacSignatureSecret:secret.slice(0,32), hmacKeySignatureSecret:secret.slice(32)}
}

export function issueChallenge() {
  return createChallenge({...keys(), algorithm:'PBKDF2/SHA-256', cost:5000,
    counter:randomInt(300,600), expiresAt:new Date(Date.now()+180000)})
}

const used = globalThis[Symbol.for('bloomcaptcha.used')] ??= new Map()
function consumeLocal(id, expires) {
  const now = Date.now()
  for (const [key,time] of used) if (time <= now) used.delete(key)
  if (used.has(id) || used.size >= 10000 || expires <= now) return false
  used.set(id, expires)
  return true
}

export async function verifyBloomCaptcha(input, consume=consumeLocal) {
  const raw = typeof input === 'string' ? input : input?.get?.('bloomcaptcha')
  if (typeof raw !== 'string' || raw.length > 4096) return false
  const config = keys()
  let challenge
  try {
    const payload = JSON.parse(raw)
    challenge = payload.challenge
    if (!challenge.parameters.expiresAt || !challenge.parameters.keySignature) return false
    const result = await verifySolution({...config, challenge, solution:payload.solution})
    if (!result.verified) return false
  } catch { return false }
  const expires = challenge.parameters.expiresAt * 1000
  return expires > Date.now() && await consume(challenge.parameters.nonce,expires) === true
}
