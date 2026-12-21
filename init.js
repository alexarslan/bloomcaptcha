#!/usr/bin/env node
import {existsSync,readFileSync,mkdirSync,writeFileSync,appendFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {dirname} from 'node:path'

if (process.argv[2] !== 'init') throw Error('Run bloomcaptcha init from your Next.js project')
const pkg = JSON.parse(readFileSync('package.json','utf8'))
const root = ['app','src/app','pages','src/pages'].find(existsSync)
if (!root || !(pkg.dependencies?.next || pkg.devDependencies?.next)) throw Error('Next.js app or pages directory required')
const app = root.endsWith('app')
const base = root+'/api/bloomcaptcha'
if (['','.js','.ts','.jsx','.tsx'].some(ext=>existsSync(base+ext))) throw Error('Existing BloomCaptcha route path, no files changed')
const file = base+(app?'/route':'')+(app && existsSync('tsconfig.json')?'.ts':'.js')
const code = app ? `export async function POST() {
  return Response.json(await issueChallenge(), {headers:{'Cache-Control':'no-store'}})
}` : `export default async function handler(req,res) {
  if (req.method !== 'POST') return res.status(405).end()
  res.setHeader('Cache-Control','no-store')
  res.json(await issueChallenge())
}`
const env = '.env.local'
if (!existsSync(env) || !/^\s*(?:export\s+)?BLOOMCAPTCHA_SECRET\s*=/m.test(readFileSync(env,'utf8'))) {
  appendFileSync('.gitignore','\n.env.local\n')
  appendFileSync(env,'\nBLOOMCAPTCHA_SECRET='+randomBytes(32).toString('hex')+'\n',{mode:0o600})
}
mkdirSync(dirname(file),{recursive:true})
writeFileSync(file,"import {issueChallenge} from '@bloomingbrands/bloomcaptcha/server'\n\n"+code+'\n',{flag:'wx'})
console.log('Created '+file+'. Restart Next.js and wire verifyBloomCaptcha into your submit handler.')
