import { JobSearch, type Selection } from '../company-research/JobSearch'
import type { PersonalReport } from '../resume-analysis/engine'
import { Link } from 'react-router'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useController, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileDropzone } from '@/components/FileDropzone'
import { Button, Input, Select, Textarea } from '@/components/ui/controls'
import { ExtractedPreview } from '@/features/resume-parser/ExtractedPreview'
import { useResumePicker } from '@/features/resume-parser/useResumePicker'
import {
  emptyFields,
  fictionalRole,
  levels,
  descriptionLimit,
  workspaceSchema,
  type AnalysisInput,
  type WorkspaceFields,
} from './workspaceSchema'

export interface SessionActions {
  onReport: (next: PersonalReport | null) => void
  sampleChanged: (active: boolean) => void
  authorize: (ok: boolean) => void
  canDiscard: () => boolean
}
interface Props extends SessionActions {
  details: boolean
  onDetailsChange: (open: boolean) => void
}

export function ResumeWorkspace({
  details,
  onDetailsChange,
  onReport,
  sampleChanged,
  authorize,
  canDiscard,
}: Props) {
  const [fromExample, setFromExample] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [prepared, setPrepared] = useState<AnalysisInput | null>(null)
  const [selection, selectJob] = useState<Selection | null>(null)
  const [health, setHealth] = useState(false)
  const [epoch, renew] = useState(0)
  const revision = useRef(0)
  function invalidate() {
    revision.current++
    setPrepared(null)
    authorize(false)
  }
  function chooseJob(job: Selection | null, healthOnly = false) {
    invalidate()
    selectJob(job)
    setHealth(healthOnly)
  }
  const submitting = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const pickerButton = useRef<HTMLButtonElement>(null)
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    clearErrors,
    setFocus,
    formState: { errors, isValid, isSubmitting, isDirty },
  } = useForm<WorkspaceFields, unknown, AnalysisInput>({
    defaultValues: emptyFields,
    resolver: zodResolver(workspaceSchema, undefined, { mode: 'sync' }),
    mode: 'onChange',
    shouldFocusError: false,
  })
  const { field } = useController({ control, name: 'resume' })
  const company = useWatch({ control, name: 'company' })
  const jobTitle = useWatch({ control, name: 'jobTitle' })
  const description = useWatch({ control, name: 'description' })

  const picker = useResumePicker({
    onClear() {
      selectJob(null)
      setHealth(false)
      renew((n) => n + 1)
      revision.current++
      sampleChanged(false)
      authorize(false)
      setPrepared(null)
      clearErrors('resume')
      setValue('resume', null)
      onDetailsChange(false)
    },
    onReady(resume) {
      if (resume.sample) {
        sampleChanged(true)
        setFromExample(true)
        reset({ ...emptyFields, ...fictionalRole, resume })
        setExpanded(true)
      }
      setValue('resume', resume, { shouldValidate: true })
      onDetailsChange(true)
    },
  })

  useEffect(() => {
    if (details) {
      heading.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [details])

  function removeResume() {
    if (!canDiscard()) return
    picker.discard()
    requestAnimationFrame(() => pickerButton.current?.focus())
  }

  function clearWorkspace() {
    if (!canDiscard()) return
    picker.discard()
    setExpanded(false)
    setFromExample(false)
    reset(emptyFields)
    requestAnimationFrame(() => pickerButton.current?.focus())
  }

  // A cached page can outlive navigation. Drop references before it is restored.
  const onPageHide = useEffectEvent(() => {
    picker.discard()
    setFromExample(false)
    reset(emptyFields)
    setExpanded(false)
  })
  useEffect(() => {
    const clear = () => onPageHide()
    window.addEventListener('pagehide', clear)
    return () => window.removeEventListener('pagehide', clear)
  }, [])

  const ready =
    !!field.value && isValid && !picker.checking && !isSubmitting && !prepared

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || picker.checking || prepared) return
    const pending = revision.current
    submitting.current = true
    try {
      await handleSubmit(
        (input) => {
          // Keep the typed hand-off in this tab. Any edit invalidates it.
          if (pending !== revision.current) return
          setPrepared(input)
          authorize(input.resume.sample)
        },
        (issues) => {
          if (issues.resume) pickerButton.current?.focus()
          else if (issues.company) setFocus('company')
          else if (issues.jobTitle) setFocus('jobTitle')
          else if (issues.location) setFocus('location')
          else if (issues.description) {
            setExpanded(true)
            requestAnimationFrame(() => setFocus('description'))
          }
        },
      )(event)
    } finally {
      submitting.current = false
    }
  }

  const fields = [
    { name: 'company', label: 'Company', placeholder: 'Enter company' },
    { name: 'jobTitle', label: 'Job title', placeholder: 'Enter job title' },
  ] as const

  return (
    <>
      {details && (
        <div className="shell details-header">
          <Button variant="link" onClick={() => onDetailsChange(false)}>
            ← Home
          </Button>
          <h1 tabIndex={-1} ref={heading}>
            Resume details
          </h1>
          <p>
            {field.value?.sample
              ? 'Sample Mode — Illustrative Results'
              : 'Selected on this device'}
            {!field.value?.sample && jobTitle.trim() && company.trim() && (
              <>
                {' '}
                / {jobTitle.trim()} at {company.trim()}
              </>
            )}
          </p>
        </div>
      )}
      {!details && field.value?.sample && (
        <div className="sample-label">Sample Mode — Illustrative Results</div>
      )}
      <form
        className="card workspace shell"
        aria-label="Resume workspace"
        noValidate
        autoComplete="off"
        spellCheck={false}
        onSubmit={submit}
        onChange={(event) => {
          const input = event.target
          if (input instanceof Element && input.closest('[data-private-draft]'))
            return
          if (!(
            input instanceof HTMLInputElement ||
            input instanceof HTMLTextAreaElement ||
            input instanceof HTMLSelectElement
          ))
            return
          if (['company', 'jobTitle', 'description'].includes(input.name)) {
            selectJob(null)
            setHealth(false)
          }
          invalidate()
        }}
      >
        <FileDropzone
          resume={field.value}
          picker={{
            ...picker,
            choose: async (...args) => {
              if (canDiscard()) await picker.choose(...args)
            },
          }}
          onRemove={removeResume}
          fieldError={errors.resume?.message}
          focusRef={pickerButton}
        />
        <section className="min-w-0" aria-labelledby="role-title">
          <h2 className="panel-heading" id="role-title">
            Target role
          </h2>
          {fromExample && !picker.checking && !field.value?.sample && (
            <p className="text-sm text-muted-foreground" role="status">
              These fields started with sample data. Review them or{' '}
              <Button
                variant="link"
                onClick={() => {
                  for (const key of [
                    'company',
                    'jobTitle',
                    'experience',
                    'location',
                    'description',
                  ] as const)
                    setValue(key, '', {
                      shouldDirty: true,
                      shouldValidate: key === 'description',
                    })
                  clearErrors()
                  setExpanded(false)
                  setFromExample(false)
                  selectJob(null)
                  setHealth(false)
                  renew((n) => n + 1)
                  onReport(null)
                  setPrepared(null)
                  setFocus('company')
                }}
              >
                Clear target fields
              </Button>
            </p>
          )}
          <div className="role-fields">
            {fields.map(({ name, label, placeholder }) => (
              <label key={name}>
                {label}
                <Input
                  {...register(name)}
                  placeholder={placeholder}
                  required
                  aria-invalid={!!errors[name]}
                  aria-describedby={errors[name] ? name + '-error' : undefined}
                />
                {errors[name] && (
                  <span
                    role="alert"
                    id={name + '-error'}
                    className="validation-error"
                  >
                    {errors[name].message}
                  </span>
                )}
              </label>
            ))}
            <label>
              Experience level
              <Select {...register('experience')}>
                <option value="">Select level</option>
                {levels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </Select>
            </label>
            <label>
              Location
              <Input
                placeholder="Enter location"
                {...register('location')}
                aria-invalid={!!errors.location}
                aria-describedby={
                  errors.location ? 'location-error' : undefined
                }
              />
              {errors.location && (
                <span
                  id="location-error"
                  className="validation-error"
                  role="alert"
                >
                  {errors.location.message}
                </span>
              )}
            </label>
          </div>
          <div className="description-action">
            <Button
              variant="link"
              aria-controls="job-description"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              <span aria-hidden="true">{expanded ? '−' : '＋'}</span>
              {expanded ? 'Hide job description' : 'Add job description'}
            </Button>
            {expanded ? (
              <span className="character-count" id="description-count">
                {description.length.toLocaleString('en-US')} /{' '}
                {descriptionLimit.toLocaleString('en-US')}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">Optional</span>
            )}
          </div>
          <Textarea
            {...register('description')}
            aria-label="Job description"
            id="job-description"
            hidden={!expanded}
            placeholder="Paste the job description"
            rows={4}
            spellCheck={false}
            aria-invalid={!!errors.description}
            aria-describedby={
              errors.description ? 'description-error' : 'description-count'
            }
          />
          {errors.description && (
            <p role="alert" id="description-error" className="validation-error">
              {errors.description.message}
            </p>
          )}
          {field.value && !field.value.sample && (
            <JobSearch
              key={JSON.stringify([company, jobTitle, epoch])}
              company={company}
              role={jobTitle}
              manual={description}
              selection={selection}
              onChoose={chooseJob}
              onCompany={(name) => {
                chooseJob(null)
                setValue('company', name, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }}
              onManual={() => {
                chooseJob(null)
                setExpanded(true)
                requestAnimationFrame(() => setFocus('description'))
              }}
              onHealth={() => chooseJob(null, true)}
            />
          )}
          {health && (
            <p>
              Health review selected. Your description is preserved.{' '}
              <Button variant="link" onClick={() => chooseJob(null)}>
                Use original description
              </Button>
            </p>
          )}
          <Button
            type="submit"
            className="optimize w-full"
            aria-disabled={!ready}
            aria-describedby="validation-note"
          >
            Optimize My Resume <span aria-hidden="true">→</span>
          </Button>
          <p
            className="device-hint"
            data-prepared={!!prepared}
            id="validation-note"
            role="status"
          >
            {prepared
              ? prepared.resume.sample
                ? 'Validation passed. No analysis has run.'
                : 'Validation passed. Local review only.'
              : picker.checking
                ? 'Checking your resume locally…'
                : 'Your resume stays on this device. Local checks only.'}
          </p>
          {prepared?.resume.sample ? (
            <Link
              tabIndex={0}
              className="button button-primary w-full mt-3"
              to="/analysis"
            >
              Explore sample analysis →
            </Link>
          ) : prepared ? (
            <ExtractedPreview
              onReport={onReport}
              company={prepared.company}
              jobTitle={prepared.jobTitle}
              resume={prepared.resume}
              source={selection?.source}
              description={
                health
                  ? ''
                  : (selection?.description ?? prepared.description ?? '')
              }
            />
          ) : null}
        </section>
      </form>
      {(isDirty ||
        field.value ||
        picker.error ||
        picker.checking ||
        expanded ||
        Object.keys(errors).length > 0) && (
        <div className="shell reset-row">
          <Button variant="link" onClick={clearWorkspace}>
            Reset workspace
          </Button>
        </div>
      )}
    </>
  )
}
