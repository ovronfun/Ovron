import { AddressPill } from '../components/AddressPill'
import { Button } from '../components/Button'
import { Modal } from '../components/Modal'
import styles from './AppPages.module.css'

export interface TxReviewProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  confirming: boolean
  networkName: string
  fromAddress: string
  networkFeeDisplay: string
  memoPreview: string
  sufficientBalance: boolean
  unit: 'ETH' | 'SOL' | 'ATOM'
  isOffChainProof?: boolean
}

export function TxReview({
  open,
  onClose,
  onConfirm,
  confirming,
  networkName,
  fromAddress,
  networkFeeDisplay,
  memoPreview,
  sufficientBalance,
  unit,
  isOffChainProof = false,
}: TxReviewProps) {
  return (
    <Modal open={open} onClose={onClose} title="Review anchor">
      <div className={styles.stack}>
        <div className={styles.reviewTable}>
          <div className={styles.reviewRow}>
            <span>Action</span>
            <strong>
              {isOffChainProof ? 'Signed proof (off-chain)' : 'Anchor post-quantum key'}
            </strong>
          </div>
          <div className={styles.reviewRow}>
            <span>Network</span>
            <strong>{networkName}</strong>
          </div>
          <div className={styles.reviewRow}>
            <span>From</span>
            <AddressPill address={fromAddress} />
          </div>
          <div className={styles.reviewRow}>
            <span>Estimated network fee</span>
            <span className={styles.mono}>{networkFeeDisplay}</span>
          </div>
          <div className={styles.reviewRow}>
            <span>Data / memo</span>
            <code className={styles.mono} style={{ fontSize: '11px', wordBreak: 'break-all' }}>
              {memoPreview}
            </code>
          </div>
        </div>

        <p className={styles.bodyText}>
          {isOffChainProof
            ? 'This signs an off-chain ADR-36 proof binding your Cosmos address to your ML-DSA-65 commitment.'
            : `This submits a mainnet anchor transaction on ${networkName} recording your ML-DSA-65 commitment. It does not approve any token or give anyone permission over your wallet.`}
        </p>

        {!sufficientBalance ? (
          <p className={styles.errorText}>
            Not enough {unit} on {networkName} to complete this transaction.
          </p>
        ) : null}

        <div className={styles.rowActions}>
          <Button
            variant="fill"
            disabled={!sufficientBalance}
            loading={confirming}
            onClick={onConfirm}
          >
            Confirm in wallet
          </Button>
          <Button variant="ghost" disabled={confirming} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  )
}
