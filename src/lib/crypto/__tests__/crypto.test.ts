import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import {
  CURRENT_CRYPTO_VERSION,
  UnsupportedCryptoVersionError,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  decryptWithKey,
  deriveWorkspaceKey,
  encryptWithKey,
  generateWorkspaceId,
  verifyWorkspaceKey,
} from '@/lib/crypto/web-crypto'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { MyWorkHubLocalDB } from '@/lib/storage/local-db'

describe('Phase 3: Web Crypto (PBKDF2 + AES-256-GCM)', () => {
  const testIterations = 100_000

  it('derives a non-extractable key and verifies passphrase via authenticated record', async () => {
    const wsId = generateWorkspaceId()
    const kdf = createKdfParameters(testIterations)
    const key = await deriveWorkspaceKey('correct-horse-battery-staple', kdf)

    expect(key.extractable).toBe(false)
    await expect(globalThis.crypto.subtle.exportKey('raw', key)).rejects.toThrow()

    const verification = await createVerificationRecord(key, wsId)
    expect(
      await verifyWorkspaceKey(key, wsId, CURRENT_CRYPTO_VERSION, verification),
    ).toBe(true)

    const wrongKey = await deriveWorkspaceKey('wrong-passphrase', kdf)
    expect(
      await verifyWorkspaceKey(wrongKey, wsId, CURRENT_CRYPTO_VERSION, verification),
    ).toBe(false)
  })

  it('encrypts and decrypts with unique nonces and rejects tampered ciphertext, nonce, or AAD', async () => {
    const wsId = generateWorkspaceId()
    const kdf = createKdfParameters(testIterations)
    const key = await deriveWorkspaceKey('my-strong-passphrase-99', kdf)
    const plaintext = JSON.stringify({ title: 'Confidential note — αβγ 🚀' })

    const p1 = await encryptWithKey({
      key,
      workspaceId: wsId,
      recordId: 'rec_1',
      entityType: 'note',
      schemaVersion: 1,
      plaintext,
    })
    const p2 = await encryptWithKey({
      key,
      workspaceId: wsId,
      recordId: 'rec_1',
      entityType: 'note',
      schemaVersion: 1,
      plaintext,
    })

    // Fresh 96-bit nonce per encryption operation
    expect(p1.ivB64).not.toBe(p2.ivB64)
    expect(p1.ciphertextB64).not.toBe(p2.ciphertextB64)

    const decrypted = await decryptWithKey({
      key,
      workspaceId: wsId,
      recordId: 'rec_1',
      entityType: 'note',
      schemaVersion: 1,
      payload: p1,
    })
    expect(decrypted).toBe(plaintext)

    // Tampered ciphertext rejection
    const tamperedCipher = `${p1.ciphertextB64.slice(0, -2)}${p1.ciphertextB64.endsWith('AA') ? 'BB' : 'AA'}`
    await expect(
      decryptWithKey({
        key,
        workspaceId: wsId,
        recordId: 'rec_1',
        entityType: 'note',
        schemaVersion: 1,
        payload: { ivB64: p1.ivB64, ciphertextB64: tamperedCipher },
      }),
    ).rejects.toThrow()

    // Tampered nonce/IV rejection
    const tamperedIv = `${p1.ivB64.slice(0, -2)}${p1.ivB64.endsWith('AA') ? 'BB' : 'AA'}`
    await expect(
      decryptWithKey({
        key,
        workspaceId: wsId,
        recordId: 'rec_1',
        entityType: 'note',
        schemaVersion: 1,
        payload: { ivB64: tamperedIv, ciphertextB64: p1.ciphertextB64 },
      }),
    ).rejects.toThrow()

    // Cross-workspace / AAD mismatch rejection
    await expect(
      decryptWithKey({
        key,
        workspaceId: 'ws_other',
        recordId: 'rec_1',
        entityType: 'note',
        schemaVersion: 1,
        payload: p1,
      }),
    ).rejects.toThrow()
  })

  it('fails safely on unsupported KDF or crypto versions', async () => {
    const kdf = { ...createKdfParameters(testIterations), version: 99 }
    await expect(deriveWorkspaceKey('passphrase', kdf)).rejects.toThrow(
      UnsupportedCryptoVersionError,
    )

    const validKey = await deriveWorkspaceKey('passphrase', createKdfParameters(testIterations))
    await expect(
      encryptWithKey({
        key: validKey,
        workspaceId: 'ws_1',
        recordId: 'r_1',
        entityType: 'task',
        schemaVersion: 1,
        cryptoVersion: 99,
        plaintext: '{}',
      }),
    ).rejects.toThrow(UnsupportedCryptoVersionError)
  })

  it('integrates cleanly with EncryptedRepository on IndexedDB', async () => {
    const db = new MyWorkHubLocalDB(`myworkhub_crypto_int_${Math.random().toString(36).slice(2)}`)
    const wsId = generateWorkspaceId()
    const key = await deriveWorkspaceKey('integration-passphrase', createKdfParameters(testIterations))
    const repo = new EncryptedRepository(db, createWebCryptoCipher(key))

    await repo.create(wsId, 'task', { id: 't_1', title: 'Encrypted task' })
    const rawRow = await db.encrypted_records.get(`${wsId}::task::t_1`)
    expect(rawRow?.ciphertextB64).toBeTruthy()
    expect(rawRow?.ciphertextB64).not.toContain('Encrypted task')

    const loaded = await repo.getById<{ id: string; title: string }>(wsId, 'task', 't_1')
    expect(loaded).toEqual({ id: 't_1', title: 'Encrypted task' })
    await db.delete()
  })
})
