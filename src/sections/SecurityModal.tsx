import { Modal } from '../components/Modal'
import { useLandingModalStore } from './modalStore'
import styles from './InfoModal.module.css'

export function SecurityModal() {
  const open = useLandingModalStore((s) => s.securityOpen)
  const closeModals = useLandingModalStore((s) => s.closeModals)

  return (
    <Modal open={open} onClose={closeModals} title="Security model">
      <div className={styles.stack}>
        <p className={styles.paragraph}>
          <strong>What Ovron does:</strong> reads public chain data, generates ML-DSA-65 keys
          locally with the open-source <code>@noble/post-quantum</code> library, and writes a
          commitment on-chain.
        </p>
        <p className={styles.paragraph}>
          <strong>What Ovron never does:</strong> never asks for a seed phrase, never requests token
          approvals or <code>setApprovalForAll</code>, never holds funds, never sends your private
          key anywhere.
        </p>
        <p className={styles.paragraph}>
          <strong>Limits:</strong> an on-chain commitment proves you created a post-quantum key at
          that time; it does not by itself move funds or change how your current wallet signs.
        </p>
        <p className={styles.paragraph}>
          <strong>Status:</strong> independent project, no third-party audit yet, use at your own
          risk.
        </p>
      </div>
    </Modal>
  )
}
