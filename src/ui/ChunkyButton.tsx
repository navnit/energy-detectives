import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

type Common = {
  variant?: 'primary' | 'secondary'
  size?: 'normal' | 'big' | 'icon'
  selected?: boolean
  children: ReactNode
  className?: string
}

type AsButton = Common & { href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>
type AsLink = Common & { href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'>

/** A button (or, with `href`, a link) with the solid lower edge used across the app. */
export function ChunkyButton(props: AsButton | AsLink) {
  const { variant = 'secondary', size = 'normal', selected = false, children, className, ...rest } = props
  const classes = [
    'chunky',
    `chunky--${variant}`,
    size !== 'normal' ? `chunky--${size}` : '',
    selected ? 'chunky--selected' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  if (props.href !== undefined) {
    return (
      <a className={classes} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={classes} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  )
}
