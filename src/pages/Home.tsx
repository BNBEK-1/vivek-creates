import { useLocation, useNavigate } from 'react-router'
import { questions } from '@/lib/questions'
import type { SessionActions } from '@/features/optimization/ResumeWorkspace'
import { useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import type { ThemeToggleProps } from '@/components/ThemeToggle'
import { ResumeWorkspace } from '@/features/optimization/ResumeWorkspace'

const steps = [
  ['Upload your resume', 'Start with a PDF or DOCX file up to 5 MB.'],
  [
    'Choose a role',
    'Add a company and role, or paste the job description for a closer match.',
  ],
  [
    'Review and preview',
    'Review sample edits and preview a template. Downloads are coming later.',
  ],
] as const

function Hero() {
  return (
    <section className="hero bg-hero text-white" aria-labelledby="headline">
      <div className="shell relative">
        <img
          className="flight"
          src={`${import.meta.env.BASE_URL}flight.webp`}
          alt=""
          width={1280}
          height={960}
          fetchPriority="high"
        />
        <p className="eyebrow">One resume. Every opportunity.</p>
        <h1 id="headline">
          Make your resume <span>fit the role.</span>
        </h1>
        <p className="intro">
          Check your resume locally, then try the sample to explore suggested
          edits and preview a resume tailored to a role.
        </p>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      tabIndex={-1}
      className="steps-section"
      aria-labelledby="steps-title"
    >
      <h2 id="steps-title" className="section-title">
        How it works
      </h2>
      <ol className="steps">
        {steps.map(([title, description], i) => (
          <li key={title}>
            <span className="step-number" aria-hidden="true">
              0{i + 1}
            </span>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
      <section className="example" aria-labelledby="comparison">
        <h3 id="comparison">One project, clearer wording</h3>
        <dl>
          <div>
            <dt>Before</dt>
            <dd>Worked on a dashboard for weekly sales using Python.</dd>
          </div>
          <div>
            <dt>After</dt>
            <dd>Built a Python dashboard to track weekly sales.</dd>
          </div>
        </dl>
      </section>
    </section>
  )
}

function Questions() {
  return (
    <section id="faq" tabIndex={-1} aria-labelledby="faq-title">
      <h2 className="section-title" id="faq-title">
        Common questions
      </h2>
      {questions.map(([question, answer]) => (
        <details key={question} name="questions">
          <summary tabIndex={0}>
            {question}
            <span aria-hidden="true" />
          </summary>
          <p className="text-muted-foreground">{answer}</p>
        </details>
      ))}
    </section>
  )
}

export function Home(
  props: ThemeToggleProps & SessionActions & { active: boolean },
) {
  const { hash } = useLocation()
  const navigate = useNavigate()
  const [selected, setDetails] = useState(false)
  const details =
    selected && !['#how-it-works', '#faq', '#privacy', '#top'].includes(hash)
  return (
    <div
      id="top"
      tabIndex={-1}
      onClickCapture={(event) => {
        if (
          details &&
          event.target instanceof Element &&
          event.target.closest('a[href^="#"],a[href^="/#"]')
        )
          setDetails(false)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
    >
      <a tabIndex={0} className="skip" href="#workspace">
        Skip to resume workspace
      </a>
      {props.active && <Navbar {...props} homepage />}
      <main tabIndex={-1}>
        {!details && <Hero />}
        <div
          id="workspace"
          tabIndex={-1}
          className={details ? 'details-view' : ''}
        >
          <ResumeWorkspace
            {...props}
            details={details}
            onDetailsChange={(open) => {
              if (open && hash && props.active) navigate('/', { replace: true })
              setDetails(open)
            }}
          />
        </div>
        <div className="shell" hidden={details}>
          <HowItWorks />
          <section id="privacy" tabIndex={-1} aria-labelledby="privacy-title">
            <h2 className="section-title" id="privacy-title">
              Privacy by design
            </h2>
            <p>
              Your file stays in this browser. We save only the theme. Reset
              clears the resume and your job description.
            </p>
          </section>
          {props.active && <Questions />}
        </div>
      </main>
      {props.active && <Footer />}
    </div>
  )
}
