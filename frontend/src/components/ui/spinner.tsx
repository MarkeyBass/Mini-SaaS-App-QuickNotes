import { cn } from '@/lib/utils'

type SpinnerProps = {
  className?: string
  size?: 'sm' | 'md'
}

export function Spinner({ className, size = 'md' }: SpinnerProps) {
  const dimension = size === 'sm' ? 'h-4 w-4' : 'h-6 w-6'
  return (
    <div
      className={cn(
        'animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary',
        dimension,
        className,
      )}
      aria-label="Loading"
    />
  )
}
