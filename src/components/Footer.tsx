import { Link, useLocation } from 'react-router'
import { Dialog } from '@/components/ui/Dialog'

export function Footer() {
  const home = useLocation().pathname === '/'
  return (
    <footer className="shell footer">
      <Link
        tabIndex={0}
        to={home ? '#top' : '/'}
        className="font-heading font-extrabold tracking-[-0.025em]"
      >
        vivek.creates
      </Link>
      <Dialog trigger="About" title="About vivek.creates">
        <p className="mt-4 text-muted-foreground">
          Tailor your resume to a target role while keeping your experience in
          your own words. You can try the file picker and role fields here.
          Explore editing with fictional data. Downloads are unavailable.{' '}
          <Link tabIndex={0} className="underline" to="/about">
            About this project
          </Link>{' '}
          ·{' '}
          <Link tabIndex={0} to="/faq">
            FAQ
          </Link>
        </p>
      </Dialog>
      <Link tabIndex={0} to={home ? '#privacy' : '/privacy'}>
        Privacy
      </Link>
    </footer>
  )
}
