import type { CipherAdapter, EncryptedPayload, KdfParameters } from '@/lib/storage/types'

export const CURRENT_CRYPTO_VERSION = 1
export const CURRENT_KDF_VERSION = 1
export const DEFAULT_PBKDF2_ITERATIONS = 600_000
export const MIN_PBKDF2_ITERATIONS = 100_000

const SALT_BYTES = 16
const IV_BYTES = 12
const VERIFICATION_MAGIC = 'myworkhub_workspace_verification_v1'

export class CryptoUnavailableError extends Error {
  constructor(message = 'Web Crypto API (crypto.subtle) is unavailable in this environment') {
    super(message)
    this.name = 'CryptoUnavailableError'
  }
}

export class UnsupportedCryptoVersionError extends Error {
  constructor(version: number, kind: 'crypto' | 'kdf' = 'crypto') {
    super(`Unsupported ${kind} version: ${version}`)
    this.name = 'UnsupportedCryptoVersionError'
  }
}

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new CryptoUnavailableError()
  return subtle
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

export function generateRandomBytes(length: number): Uint8Array {
  if (!globalThis.crypto?.getRandomValues) {
    throw new CryptoUnavailableError('crypto.getRandomValues is unavailable')
  }
  const buf = new Uint8Array(length)
  globalThis.crypto.getRandomValues(buf)
  return buf
}

export function generateWorkspaceId(): string {
  const bytes = generateRandomBytes(16)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `ws_${hex}`
}

export function generateSaltB64(): string {
  return bytesToBase64(generateRandomBytes(SALT_BYTES))
}

export function createKdfParameters(iterations = DEFAULT_PBKDF2_ITERATIONS): KdfParameters {
  return {
    algorithm: 'PBKDF2',
    hash: 'SHA-256',
    iterations,
    saltB64: generateSaltB64(),
    version: CURRENT_KDF_VERSION,
  }
}

export async function deriveWorkspaceKey(
  passphrase: string,
  kdf: KdfParameters,
): Promise<CryptoKey> {
  if (kdf.version !== CURRENT_KDF_VERSION || kdf.algorithm !== 'PBKDF2' || kdf.hash !== 'SHA-256') {
    throw new UnsupportedCryptoVersionError(kdf.version, 'kdf')
  }
  if (kdf.iterations < MIN_PBKDF2_ITERATIONS) {
    throw new Error(`PBKDF2 iteration count ${kdf.iterations} is below minimum policy`)
  }

  const subtle = getSubtle()
  const encoder = new TextEncoder()
  const passBytes = encoder.encode(passphrase)
  const saltBytes = base64ToBytes(kdf.saltB64)

  try {
    const baseKey = await subtle.importKey(
      'raw',
      toArrayBuffer(passBytes),
      'PBKDF2',
      false,
      ['deriveKey'],
    )
    return await subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: toArrayBuffer(saltBytes),
        iterations: kdf.iterations,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false, // non-extractable
      ['encrypt', 'decrypt'],
    )
  } finally {
    passBytes.fill(0)
  }
}

function buildAad(
  workspaceId: string,
  recordId: string,
  entityType: string,
  schemaVersion: number,
  cryptoVersion: number,
): ArrayBuffer {
  const encoder = new TextEncoder()
  const bytes = encoder.encode(
    `${workspaceId}|${recordId}|${entityType}|${schemaVersion}|${cryptoVersion}`,
  )
  return toArrayBuffer(bytes)
}

export async function encryptWithKey(input: {
  key: CryptoKey
  workspaceId: string
  recordId: string
  entityType: string
  schemaVersion: number
  cryptoVersion?: number
  plaintext: string
}): Promise<EncryptedPayload> {
  const cryptoVersion = input.cryptoVersion ?? CURRENT_CRYPTO_VERSION
  if (cryptoVersion !== CURRENT_CRYPTO_VERSION) {
    throw new UnsupportedCryptoVersionError(cryptoVersion, 'crypto')
  }

  const subtle = getSubtle()
  const iv = generateRandomBytes(IV_BYTES)
  const encoder = new TextEncoder()
  const plaintextBytes = encoder.encode(input.plaintext)

  try {
    const ciphertextBuf = await subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(iv),
        additionalData: buildAad(
          input.workspaceId,
          input.recordId,
          input.entityType,
          input.schemaVersion,
          cryptoVersion,
        ),
      },
      input.key,
      toArrayBuffer(plaintextBytes),
    )

    return {
      ivB64: bytesToBase64(iv),
      ciphertextB64: bytesToBase64(new Uint8Array(ciphertextBuf)),
    }
  } finally {
    plaintextBytes.fill(0)
  }
}

export async function decryptWithKey(input: {
  key: CryptoKey
  workspaceId: string
  recordId: string
  entityType: string
  schemaVersion: number
  cryptoVersion?: number
  payload: EncryptedPayload
}): Promise<string> {
  const cryptoVersion = input.cryptoVersion ?? CURRENT_CRYPTO_VERSION
  if (cryptoVersion !== CURRENT_CRYPTO_VERSION) {
    throw new UnsupportedCryptoVersionError(cryptoVersion, 'crypto')
  }

  const subtle = getSubtle()
  const iv = base64ToBytes(input.payload.ivB64)
  if (iv.byteLength !== IV_BYTES) {
    throw new Error('Invalid AES-GCM nonce length')
  }
  const ciphertext = base64ToBytes(input.payload.ciphertextB64)

  const decryptedBuf = await subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: buildAad(
        input.workspaceId,
        input.recordId,
        input.entityType,
        input.schemaVersion,
        cryptoVersion,
      ),
    },
    input.key,
    toArrayBuffer(ciphertext),
  )

  return new TextDecoder().decode(decryptedBuf)
}

export async function createVerificationRecord(
  key: CryptoKey,
  workspaceId: string,
  cryptoVersion = CURRENT_CRYPTO_VERSION,
): Promise<EncryptedPayload> {
  return encryptWithKey({
    key,
    workspaceId,
    recordId: '__verification__',
    entityType: 'workspace',
    schemaVersion: 1,
    cryptoVersion,
    plaintext: JSON.stringify({
      magic: VERIFICATION_MAGIC,
      workspaceId,
      cryptoVersion,
    }),
  })
}

export async function verifyWorkspaceKey(
  key: CryptoKey,
  workspaceId: string,
  cryptoVersion: number,
  verificationRecord: EncryptedPayload,
): Promise<boolean> {
  if (cryptoVersion !== CURRENT_CRYPTO_VERSION) {
    throw new UnsupportedCryptoVersionError(cryptoVersion, 'crypto')
  }
  try {
    const raw = await decryptWithKey({
      key,
      workspaceId,
      recordId: '__verification__',
      entityType: 'workspace',
      schemaVersion: 1,
      cryptoVersion,
      payload: verificationRecord,
    })
    const parsed = JSON.parse(raw) as {
      magic?: string
      workspaceId?: string
      cryptoVersion?: number
    }
    return (
      parsed.magic === VERIFICATION_MAGIC &&
      parsed.workspaceId === workspaceId &&
      parsed.cryptoVersion === cryptoVersion
    )
  } catch {
    return false
  }
}

export function createWebCryptoCipher(
  key: CryptoKey,
  cryptoVersion = CURRENT_CRYPTO_VERSION,
): CipherAdapter {
  return {
    encrypt: ({ workspaceId, recordId, entityType, schemaVersion, plaintext }) =>
      encryptWithKey({
        key,
        workspaceId,
        recordId,
        entityType,
        schemaVersion,
        cryptoVersion,
        plaintext,
      }),
    decrypt: ({ workspaceId, recordId, entityType, schemaVersion, payload }) =>
      decryptWithKey({
        key,
        workspaceId,
        recordId,
        entityType,
        schemaVersion,
        cryptoVersion,
        payload,
      }),
  }
}

export async function benchmarkKdfIterations(
  sampleIterations = 100_000,
): Promise<{ sampleIterations: number; elapsedMs: number; recommendedIterations: number }> {
  const start = performance.now()
  await deriveWorkspaceKey('benchmark-passphrase-only', createKdfParameters(sampleIterations))
  const elapsedMs = Math.max(1, performance.now() - start)
  // Target ~300ms-600ms unlock latency, bounded to [300_000, 600_000]
  const scaled = Math.round((400 / elapsedMs) * sampleIterations)
  const recommendedIterations = Math.max(300_000, Math.min(600_000, scaled))
  return { sampleIterations, elapsedMs, recommendedIterations }
}
