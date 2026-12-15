import { forwardRef, type HTMLAttributes } from 'react'
import styles from './Glass.module.css'

export interface GlassProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
}

export const Glass = forwardRef<HTMLDivElement, GlassProps>(function Glass(
  { interactive = false, className, children, ...rest },
  ref,
) {
  const classes = [styles.glass, interactive ? styles.interactive : '', className ?? '']
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={ref} className={classes} {...rest}>
      {children}
    </div>
  )
})
