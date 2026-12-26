import type { PersonalReport } from '@/features/resume-analysis/engine'
import {
  BrowserRouter,
  Link,
  useLocation,
  Navigate,
  useNavigate,
} from 'react-router'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { Recovery } from '@/components/ui/Recovery'

import { questions } from '@/lib/questions'
import { lazy, Suspense, useRef, useLayoutEffect, useState } from 'react'
import '@/styles/flow.css'

import { readTheme, saveTheme } from '@/lib/theme'
import { Home } from '@/pages/Home'

const PersonalResults = lazy(async () => ({
  default: (await import('./features/resume-analysis/PersonalResults'))
    .PersonalResults,
}))
const Workflow = lazy(async () => ({
  default: (await import('@/pages/Workflow')).Workflow,
}))
export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Shell />
    </BrowserRouter>
  )
}
function Shell() {
  const [theme, setTheme] = useState(readTheme)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function switchTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    saveTheme(next)
  }

  const { pathname: path, hash, state } = useLocation()
  const nav = useNavigate()
  const [personal, showPersonal] = useState<PersonalReport | null>(null)
  const [sample, setSample] = useState(false)
  const [opened, setOpened] = useState(false)
  const [valid, authorize] = useState(false)
  const [version, reset] = useState(0)
  const dirty = useRef(false)
  const previous = useRef(path)
  const home = path === '/'
  const themeProps = { dark: theme === 'dark', onThemeChange: switchTheme }
  const protectedRoute = [
    '/analysis',
    '/results',
    '/editor',
    '/export',
  ].includes(path)
  const personalResults = path === '/results' && !sample && personal
  const visible = protectedRoute && valid && sample
  useLayoutEffect(() => {
    document.title = home ? 'vivek.creates' : path.slice(1) + ' · vivek.creates'
    if (hash && home) {
      // Set fragment focus in this commit. A deferred callback can steal the next Tab or Enter.
      const target = document.getElementById(hash.slice(1))
      target?.scrollIntoView()
      target?.focus({ preventScroll: true })
      return
    }
    const returning = previous.current !== path
    previous.current = path
    if (home && !returning) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    document
      .querySelector<HTMLElement>(home ? '#top main' : 'main.flow')
      ?.focus({ preventScroll: true })
  }, [path, hash, home])
  const notice = state?.notice
  return (
    <>
      {sample && !home && !protectedRoute && (
        <div className="sample-label">Sample Mode — Illustrative Results</div>
      )}
      {home && notice && (
        <Recovery
          code={notice === 'expired' ? 'expired' : 'results'}
          onRecover={() => nav('/', { replace: true })}
          label="Dismiss"
        />
      )}
      <div hidden={!home}>
        <Home
          key={version}
          active={home}
          {...themeProps}
          onReport={showPersonal}
          sampleChanged={(active) => {
            showPersonal(null)
            setSample(active)
            if (!active) setOpened(false)
          }}
          authorize={(ok) => {
            showPersonal(null)
            authorize(ok)
            if (ok) setOpened(true)
          }}
          canDiscard={() =>
            !dirty.current || window.confirm('Discard your sample edits?')
          }
        />
      </div>

      {!home && <Navbar {...themeProps} />}
      <main id="content" className="flow shell" tabIndex={-1} hidden={home}>
        {protectedRoute && !visible && !personalResults && (
          <Navigate replace to="/" state={{ notice: 'expired' }} />
        )}
        {personalResults && (
          <Suspense fallback={<p role="status">Opening results…</p>}>
            <PersonalResults
              report={personalResults}
              onReset={() => {
                showPersonal(null)
                reset((v) => v + 1)
                nav('/', { replace: true })
              }}
            />
          </Suspense>
        )}
        {sample && opened && (
          <Suspense fallback={<p role="status">Opening sample…</p>}>
            <Workflow
              active={visible}
              dirtyRef={dirty}
              restart={() => {
                showPersonal(null)
                setSample(false)
                setOpened(false)
                authorize(false)
                reset((v) => v + 1)
                nav('/', { replace: true })
              }}
            />
          </Suspense>
        )}
        {!home && !protectedRoute && <Info path={path} />}
      </main>
      {!home && <Footer />}
    </>
  )
}
function Info({ path }: { path: string }) {
  const data: Record<
    string,
    [string, ReadonlyArray<readonly [string, string]>]
  > = {
    '/privacy': [
      'Privacy',
      [
        [
          'On this device',
          'A local worker checks your file in this browser. Reset or reload to clear the session. Only the theme preference is saved.',
        ],
        [
          'Company research',
          'Optional job lookup sends only a supported company and role to our research service after you agree. It checks Greenhouse by board and job ID. Resume text and descriptions stay in this browser.',
        ],
        [
          'Your choices',
          'Sample downloads are disabled. Personal drafts can be exported locally to PDF or DOCX. Only download to a location you control.',
        ],
      ],
    ],
    '/about': [
      'About vivek.creates',
      [
        [
          'One Resume. Every Opportunity.',
          'Explore how to adapt your resume to a particular opening without creating an account.',
        ],
        [
          'Your experience, in your words',
          'You decide what belongs. Sample mode demonstrates wording changes. Personal files support local extraction, evidence-based feedback, editing and export.',
        ],
      ],
    ],
    '/faq': ['Common questions', questions],
  }
  const [title, items] = data[path] ?? [
    '404 · Page not found',
    [
      [
        'This address is unavailable',
        'Use the Home link to return to your workspace.',
      ],
    ],
  ]
  return (
    <article className="info">
      <Link tabIndex={0} className="button button-link back" to="/">
        ← Home
      </Link>
      <h1>{title}</h1>
      <p>vivek.creates / One Resume. Every Opportunity.</p>
      {items.map(([heading, text]) => (
        <section key={heading} className="card">
          <h2>{heading}</h2>
          <p>{text}</p>
        </section>
      ))}
      <div className="actions">
        {['/privacy', '/about', '/faq']
          .filter((x) => x !== path)
          .map((x) => (
            <Link tabIndex={0} className="button button-link" key={x} to={x}>
              {x.slice(1).toUpperCase()}
            </Link>
          ))}
      </div>
    </article>
  )
}
