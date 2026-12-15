import { useState, type DragEvent, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { useToastStore } from '../components/toastStore'
import { usePageMeta } from '../lib/usePageMeta'
import { base64ToBytes, bytesToBase64, utf8ToBytes } from '../pq/commitment'
import { Identicon } from '../pq/Identicon'
import {
  decryptKeyfileToSeed,
  encryptSeedToKeyfile,
  evaluatePassphraseStrength,
  MIN_PASSPHRASE_LENGTH,
  parseKeyfileJson,
} from '../pq/keyfile'
import {
  generateVaultKey,
  lockVault,
  signWithVaultKey,
  unlockVaultFromSeed,
  verifyMlDsa65Signature,
} from '../pq/pqClient'
import { useVaultStore } from '../pq/vaultStore'
import styles from './AppPages.module.css'

function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function Vault() {
  usePageMeta(
    'Vault — Ovron',
    'Generate and encrypt an ML-DSA-65 post-quantum keypair locally in your browser.',
  )
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'import' ? 'import' : 'create'

  const unlocked = useVaultStore((s) => s.unlocked)
  const publicKey = useVaultStore((s) => s.publicKey)
  const fingerprint = useVaultStore((s) => s.fingerprint)
  const pushToast = useToastStore((s) => s.push)

  const [tab, setTab] = useState<'create' | 'import'>(initialTab)
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const [importFileText, setImportFileText] = useState<string | null>(null)
  const [importFileName, setImportFileName] = useState<string | null>(null)
  const [importPassphrase, setImportPassphrase] = useState('')
  const [dragging, setDragging] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const [signInput, setSignInput] = useState('Ovron post-quantum test message')
  const [signResult, setSignResult] = useState<{ sigBase64: string; byteLength: number } | null>(
    null,
  )
  const [signing, setSigning] = useState(false)

  const [verifyPubKey, setVerifyPubKey] = useState('')
  const [verifyMsg, setVerifyMsg] = useState('')
  const [verifySig, setVerifySig] = useState('')
  const [verifyOutcome, setVerifyOutcome] = useState<'valid' | 'invalid' | null>(null)

  const strength = evaluatePassphraseStrength(passphrase)
  const strengthColors = [
    'transparent',
    'var(--error)',
    'var(--coral)',
    'var(--peach)',
    'var(--mint)',
  ]

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    setCreateError(null)

    if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
      setCreateError(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`)
      return
    }
    if (passphrase !== confirmPassphrase) {
      setCreateError('Passphrases do not match.')
      return
    }

    setCreating(true)
    const seed = crypto.getRandomValues(new Uint8Array(32))
    try {
      const encryptedSeedCopy = new Uint8Array(seed)
      const generated = await generateVaultKey(seed)
      const keyfile = await encryptSeedToKeyfile({
        seed: encryptedSeedCopy,
        publicKey: generated.publicKey,
        passphrase,
      })
      encryptedSeedCopy.fill(0)

      downloadJsonFile(`ovron-key-${generated.fingerprint}.json`, keyfile)
      setPassphrase('')
      setConfirmPassphrase('')
      setVerifyPubKey(bytesToBase64(generated.publicKey))
      pushToast({
        type: 'success',
        message: `ML-DSA-65 key created and keyfile downloaded (${generated.fingerprint}).`,
      })
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Failed to create key.')
    } finally {
      setCreating(false)
    }
  }

  const readSelectedFile = async (file: File | undefined) => {
    if (!file) {
      return
    }
    setImportError(null)
    setImportFileName(file.name)
    const text = await file.text()
    setImportFileText(text)
  }

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    void readSelectedFile(event.dataTransfer.files[0])
  }

  const handleImport = async (event: FormEvent) => {
    event.preventDefault()
    setImportError(null)
    if (!importFileText) {
      setImportError('Select an Ovron keyfile first.')
      return
    }

    setImporting(true)
    try {
      const keyfile = parseKeyfileJson(importFileText)
      const seed = await decryptKeyfileToSeed(keyfile, importPassphrase)
      const expectedPublicKey = base64ToBytes(keyfile.publicKey)
      const unlockedKey = await unlockVaultFromSeed(seed, expectedPublicKey)
      setImportPassphrase('')
      setVerifyPubKey(bytesToBase64(unlockedKey.publicKey))
      pushToast({
        type: 'success',
        message: `Key unlocked (${unlockedKey.fingerprint}).`,
      })
    } catch {
      setImportError('Wrong passphrase or damaged keyfile.')
    } finally {
      setImporting(false)
    }
  }

  const handleSign = async () => {
    setSigning(true)
    try {
      const signature = await signWithVaultKey(utf8ToBytes(signInput))
      const sigBase64 = bytesToBase64(signature)
      setSignResult({ sigBase64, byteLength: signature.length })
      if (publicKey) {
        setVerifyPubKey(bytesToBase64(publicKey))
      }
      setVerifyMsg(signInput)
      setVerifySig(sigBase64)
      setVerifyOutcome(null)
    } catch (error) {
      pushToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to sign message.',
      })
    } finally {
      setSigning(false)
    }
  }

  const handleVerify = async () => {
    try {
      const pubBytes = base64ToBytes(verifyPubKey.trim())
      const sigBytes = base64ToBytes(verifySig.trim())
      const valid = await verifyMlDsa65Signature(sigBytes, utf8ToBytes(verifyMsg), pubBytes)
      setVerifyOutcome(valid ? 'valid' : 'invalid')
    } catch {
      setVerifyOutcome('invalid')
    }
  }

  return (
    <div className={styles.stack}>
      <Glass className={styles.banner}>
        Your post-quantum key is created and encrypted in this tab. If you lose the keyfile or the
        passphrase, nobody can recover it, including us.
      </Glass>

      {unlocked && publicKey && fingerprint ? (
        <Glass className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Unlocked ML-DSA-65 key</span>
            <Chip variant="up">In memory only</Chip>
          </div>
          <div className={styles.inputRow}>
            <Identicon publicKey={publicKey} size={52} />
            <div className={styles.flex1}>
              <div className={styles.mono}>{fingerprint}</div>
              <div className={styles.muted}>
                Public key: {publicKey.length} bytes (NIST FIPS 204)
              </div>
            </div>
            <Button variant="ghost" onClick={() => void lockVault()}>
              Lock key
            </Button>
          </div>
        </Glass>
      ) : null}

      <div className={styles.tabBar} role="tablist" aria-label="Vault mode">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'create'}
          className={[styles.tab, tab === 'create' ? styles.tabActive : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => setTab('create')}
        >
          Create keypair
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'import'}
          className={[styles.tab, tab === 'import' ? styles.tabActive : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => setTab('import')}
        >
          Import keyfile
        </button>
      </div>

      {tab === 'create' ? (
        <Glass className={styles.card}>
          <h2 className={styles.cardTitle}>Create ML-DSA-65 keypair</h2>
          <form className={styles.stack} onSubmit={(e) => void handleCreate(e)}>
            <label className={styles.fieldLabel}>
              <span>Passphrase (minimum 12 characters)</span>
              <div className={styles.inputRow}>
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`${styles.input} ${styles.flex1}`}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter a strong passphrase"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className={styles.smallButton}
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className={styles.stack} style={{ gap: '6px' }}>
              <div className={styles.strengthBar}>
                <div
                  className={styles.strengthFill}
                  style={{
                    width: `${(strength.score / 4) * 100}%`,
                    background: strengthColors[strength.score],
                  }}
                />
              </div>
              <span className={styles.muted}>{strength.label}</span>
            </div>

            <label className={styles.fieldLabel}>
              <span>Confirm passphrase</span>
              <input
                type={showPass ? 'text' : 'password'}
                className={styles.input}
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Re-enter passphrase"
                autoComplete="new-password"
              />
            </label>

            {createError ? <p className={styles.errorText}>{createError}</p> : null}

            <div className={styles.rowActions}>
              <Button type="submit" variant="fill" loading={creating}>
                Generate &amp; download keyfile
              </Button>
            </div>
          </form>
        </Glass>
      ) : (
        <Glass className={styles.card}>
          <h2 className={styles.cardTitle}>Import encrypted keyfile</h2>
          <form className={styles.stack} onSubmit={(e) => void handleImport(e)}>
            <label
              className={[styles.dropzone, dragging ? styles.dropzoneActive : '']
                .filter(Boolean)
                .join(' ')}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={(e) => void readSelectedFile(e.target.files?.[0])}
              />
              {importFileName
                ? `Loaded: ${importFileName}`
                : 'Drop your ovron-key-*.json file here, or click to select'}
            </label>

            <label className={styles.fieldLabel}>
              <span>Passphrase</span>
              <input
                type="password"
                className={styles.input}
                value={importPassphrase}
                onChange={(e) => setImportPassphrase(e.target.value)}
                placeholder="Enter keyfile passphrase"
                autoComplete="current-password"
              />
            </label>

            {importError ? <p className={styles.errorText}>{importError}</p> : null}

            <div className={styles.rowActions}>
              <Button type="submit" variant="fill" loading={importing}>
                Decrypt &amp; unlock
              </Button>
            </div>
          </form>
        </Glass>
      )}

      <div className={styles.grid2}>
        <Glass className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Sign message</h2>
            {signResult ? <Chip variant="up">{signResult.byteLength} bytes</Chip> : null}
          </div>
          <textarea
            className={styles.textarea}
            value={signInput}
            onChange={(e) => setSignInput(e.target.value)}
            placeholder="Message to sign with ML-DSA-65"
          />
          <div className={styles.rowActions}>
            <Button
              variant="ghost"
              disabled={!unlocked}
              loading={signing}
              onClick={() => void handleSign()}
            >
              Sign with unlocked key
            </Button>
          </div>
          {signResult ? (
            <label className={styles.fieldLabel}>
              <span>Signature (base64, {signResult.byteLength} bytes)</span>
              <textarea className={styles.textarea} readOnly value={signResult.sigBase64} />
            </label>
          ) : null}
        </Glass>

        <Glass className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Verify signature</h2>
            {verifyOutcome === 'valid' ? <Chip variant="up">Valid signature</Chip> : null}
            {verifyOutcome === 'invalid' ? <Chip variant="down">Invalid signature</Chip> : null}
          </div>
          <label className={styles.fieldLabel}>
            <span>Public key (base64)</span>
            <input
              className={styles.input}
              value={verifyPubKey}
              onChange={(e) => setVerifyPubKey(e.target.value)}
              placeholder="Paste ML-DSA-65 public key base64"
            />
          </label>
          <label className={styles.fieldLabel}>
            <span>Message</span>
            <input
              className={styles.input}
              value={verifyMsg}
              onChange={(e) => setVerifyMsg(e.target.value)}
              placeholder="Original UTF-8 message"
            />
          </label>
          <label className={styles.fieldLabel}>
            <span>Signature (base64)</span>
            <textarea
              className={styles.textarea}
              value={verifySig}
              onChange={(e) => setVerifySig(e.target.value)}
              placeholder="Paste ML-DSA-65 signature base64"
            />
          </label>
          <div className={styles.rowActions}>
            <Button variant="ghost" onClick={() => void handleVerify()}>
              Verify ML-DSA-65
            </Button>
          </div>
        </Glass>
      </div>
    </div>
  )
}
