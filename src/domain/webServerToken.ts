import { randomBytes } from 'crypto'

export function generateWebServerToken(): string {
  return randomBytes(24).toString('hex')
}

/** Mint a token when headless starts with an empty one so loopback is never anonymous. */
export function resolveOrMintWebAuthToken(opts: {
  envToken: string
  storedToken: string
  authDisabled: boolean
  save: (token: string) => void
}): { token: string; minted: boolean } {
  if (opts.authDisabled) {
    return { token: (opts.envToken || opts.storedToken).trim(), minted: false }
  }
  const existing = (opts.envToken || opts.storedToken).trim()
  if (existing) return { token: existing, minted: false }
  const token = generateWebServerToken()
  opts.save(token)
  return { token, minted: true }
}
