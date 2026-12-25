import { Link, useLocation } from 'react-router'
import { Dialog } from '@/components/ui/Dialog'
import { ThemeToggle, type ThemeToggleProps } from './ThemeToggle'

function NavLinks({ mobile = false }: { mobile?: boolean }) {
  const home = useLocation().pathname === '/'
  return (
    <>
      <Link tabIndex={0} to="/#how-it-works">
        How it works
      </Link>
      <Link tabIndex={0} to="/privacy">
        Privacy
      </Link>
      {mobile && (
        <>
          <Link tabIndex={0} to={home ? '#faq' : '/faq'}>
            Common questions
          </Link>
          <Link tabIndex={0} to="/about">
            About
          </Link>
        </>
      )}
      <a
        tabIndex={0}
        href="https://github.com/BNBEK-1/vivek-creates"
        rel="noopener noreferrer"
        target="_blank"
      >
        GitHub <span aria-hidden="true">↗</span>
      </a>
    </>
  )
}

export function Navbar(props: ThemeToggleProps & { homepage?: boolean }) {
  return (
    <header className="bg-hero text-white">
      {!props.homepage && (
        <a tabIndex={0} className="skip" href="#content">
          Skip to content
        </a>
      )}
      <nav className="shell nav-bar" aria-label="Main">
        <Link
          tabIndex={0}
          to="/#top"
          className="wordmark"
          aria-label="vivek.creates"
        >
          vivek<span className="text-brand-dot">.</span>creates
        </Link>
        <div className="wide-nav">
          <NavLinks />
        </div>
        <Dialog title="Menu" trigger="Menu" className="menu-trigger">
          <div className="menu-links">
            <NavLinks mobile />
          </div>
        </Dialog>
        <ThemeToggle {...props} />
      </nav>
    </header>
  )
}
