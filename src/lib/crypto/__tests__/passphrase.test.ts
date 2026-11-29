import { describe, expect, it } from 'vitest'
import { evaluatePassphrase } from '@/lib/crypto/passphrase-policy'

describe('Phase 4: Passphrase Policy', () => {
  it('rejects short or weak passphrases and accepts strong ones', () => {
    expect(evaluatePassphrase('short').valid).toBe(false)
    expect(evaluatePassphrase('alllowercase').valid).toBe(false)
    expect(evaluatePassphrase('MyWorkHub99').valid).toBe(true)
    const strong = evaluatePassphrase('Atlantic!Ink#2026')
    expect(strong.valid).toBe(true)
    expect(strong.score).toBe(4)
    expect(strong.label).toBe('Strong')
  })
})
