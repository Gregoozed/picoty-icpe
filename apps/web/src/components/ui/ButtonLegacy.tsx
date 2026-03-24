import { Button as ShadcnButton } from './button'
import type { ComponentProps } from 'react'

type LegacyVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type LegacySize = 'sm' | 'md' | 'lg'

const variantMap: Record<LegacyVariant, ComponentProps<typeof ShadcnButton>['variant']> = {
  primary: 'default',
  secondary: 'secondary',
  danger: 'destructive',
  ghost: 'ghost',
}

const sizeMap: Record<LegacySize, ComponentProps<typeof ShadcnButton>['size']> = {
  sm: 'sm',
  md: 'default',
  lg: 'lg',
}

interface ButtonProps extends Omit<ComponentProps<typeof ShadcnButton>, 'variant' | 'size'> {
  variant?: LegacyVariant
  size?: LegacySize
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  ...props
}: ButtonProps) {
  return (
    <ShadcnButton
      variant={variantMap[variant]}
      size={sizeMap[size]}
      loading={loading}
      {...props}
    />
  )
}
