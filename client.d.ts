import type {ReactElement} from 'react'
export function BloomCaptcha(props:{
  variant?: 'seed'|'flower'|'checkbox'|'invisible'
  mode?: 'hold'|'tap'|'auto'
  theme?: 'light'|'dark'|'auto'
  endpoint?: string
  disableSubmit?: boolean
  onVerify?: () => void
  onExpire?: (reason: 'timeout'|'reset'|'submit'|'unmount') => void
  onError?: (error: Error) => void
}): ReactElement
