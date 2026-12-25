import { Button } from '@/components/ui/controls'

export interface ThemeToggleProps {
  dark: boolean
  onThemeChange: () => void
}

export function ThemeToggle({ dark, onThemeChange }: ThemeToggleProps) {
  return (
    <Button
      variant="icon"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onThemeChange}
    >
      <span aria-hidden="true">{dark ? '◑' : '◐'}</span>
    </Button>
  )
}
