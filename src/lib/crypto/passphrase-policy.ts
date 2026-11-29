export type PassphraseStrength = {
  score: 0 | 1 | 2 | 3 | 4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Good' | 'Strong'
  valid: boolean
  hints: string[]
}

export const MIN_PASSPHRASE_LENGTH = 10

export function evaluatePassphrase(passphrase: string): PassphraseStrength {
  const hints: string[] = []
  let score = 0

  if (passphrase.length >= MIN_PASSPHRASE_LENGTH) {
    score += 1
  } else {
    hints.push(`Use at least ${MIN_PASSPHRASE_LENGTH} characters`)
  }

  if (/[a-z]/.test(passphrase) && /[A-Z]/.test(passphrase)) {
    score += 1
  } else {
    hints.push('Mix uppercase and lowercase letters')
  }

  if (/\d/.test(passphrase)) {
    score += 1
  } else {
    hints.push('Include at least one number')
  }

  if (/[^a-zA-Z0-9]/.test(passphrase) || passphrase.length >= 16) {
    score += 1
  } else {
    hints.push('Add a symbol or use 16+ characters')
  }

  const labels: Record<0 | 1 | 2 | 3 | 4, PassphraseStrength['label']> = {
    0: 'Too weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  }

  const typedScore = Math.min(4, score) as 0 | 1 | 2 | 3 | 4
  const valid = passphrase.length >= MIN_PASSPHRASE_LENGTH && typedScore >= 2

  return {
    score: typedScore,
    label: labels[typedScore],
    valid,
    hints,
  }
}
