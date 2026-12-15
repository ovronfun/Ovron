export function truncateAddress(address: string, head = 6, tail = 4, separator = '...'): string {
  const trimmed = address.trim()
  if (trimmed.length <= head + tail + 1) {
    return trimmed
  }
  return `${trimmed.slice(0, head)}${separator}${trimmed.slice(-tail)}`
}

export function formatBigIntUnits(value: bigint, decimals: number, maxFraction = 4): string {
  if (decimals <= 0) {
    return value.toString()
  }
  const negative = value < 0n
  const abs = negative ? -value : value
  const divisor = 10n ** BigInt(decimals)
  const whole = abs / divisor
  const remainder = abs % divisor

  if (remainder === 0n || maxFraction <= 0) {
    return `${negative ? '-' : ''}${whole.toString()}`
  }

  const padded = remainder.toString().padStart(decimals, '0')
  const sliced = padded.slice(0, maxFraction).replace(/0+$/, '')
  if (sliced.length === 0) {
    return `${negative ? '-' : ''}${whole.toString()}`
  }
  return `${negative ? '-' : ''}${whole.toString()}.${sliced}`
}
