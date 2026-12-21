export function issueChallenge(): Promise<unknown>
export function verifyBloomCaptcha(input: FormData|string, consume?:(nonce:string,expiresAtMs:number)=>boolean|Promise<boolean>): Promise<boolean>
