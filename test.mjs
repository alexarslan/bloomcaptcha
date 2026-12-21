import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {issueChallenge, verifyBloomCaptcha} from './server.js'
import {solveChallenge} from 'altcha-lib'
import {deriveKey} from 'altcha-lib/algorithms/web/pbkdf2'
process.env.BLOOMCAPTCHA_SECRET=randomBytes(32).toString('hex')
test('reject missing, malformed, tampered and concurrent reuse',async()=>{
  const challenge=await issueChallenge()
  const solution=await solveChallenge({challenge,deriveKey})
  const token=JSON.stringify({challenge,solution})
  for(const value of [null,'invalid',token.replace(challenge.parameters.nonce,'wrong')])
    assert.equal(await verifyBloomCaptcha(value),false)
  const entries=await Promise.all([verifyBloomCaptcha(token),verifyBloomCaptcha(token)])
  assert.equal(entries.filter(Boolean).length,1)
})
