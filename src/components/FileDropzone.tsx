import { useId, useRef, useState, type Ref } from 'react'
import { Button } from '@/components/ui/controls'
import type { CheckedResume } from '@/features/resume-parser/validate'
import { displaySize } from '@/features/resume-parser/fileSelection'
import type { useResumePicker } from '@/features/resume-parser/useResumePicker'
import cloud from '../../designs/cloud-browser.svg?no-inline'
import arrow from '../../designs/arrow.svg?no-inline'

type DropzoneProps = {
  resume: CheckedResume | null
  picker: ReturnType<typeof useResumePicker>
  fieldError: string | undefined
  focusRef: Ref<HTMLButtonElement>
  onRemove: () => void
}

export function FileDropzone({
  resume,
  picker,
  fieldError,
  focusRef,
  onRemove,
}: DropzoneProps) {
  const input = useRef<HTMLInputElement>(null)
  const hint = useId()
  const issueId = useId()
  const [dragging, setDragging] = useState(false)
  const error = picker.error || (!picker.checking && fieldError)
  const open = () => input.current?.click()

  return (
    <section aria-labelledby="resume-heading" className="min-w-0">
      <h2 className="panel-heading" id="resume-heading">
        {resume ? 'Selected resume' : 'Your resume'}
      </h2>
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx"
        hidden
        aria-label="Choose resume file"
        onChange={(event) => {
          void picker.choose(event.target.files)
          event.target.value = ''
        }}
      />
      <div
        className="dropzone"
        data-dragging={dragging}
        data-selected={!!resume}
        data-invalid={!!error}
        aria-busy={picker.checking}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
          setDragging(true)
        }}
        onDragLeave={(event) => {
          const target = event.relatedTarget
          if (!(target instanceof Node && event.currentTarget.contains(target)))
            setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void picker.choose(event.dataTransfer.files)
        }}
      >
        {!resume && (
          <div className="upload-icon" aria-hidden="true">
            <img src={cloud} alt="" />
            <img src={arrow} alt="" />
          </div>
        )}
        <div role="status" className="drop-title">
          {picker.checking ? (
            'Checking file…'
          ) : resume ? (
            <bdi>{resume.file.name}</bdi>
          ) : dragging ? (
            'Release to select'
          ) : (
            <>
              <span className="wide-prompt">Drop your resume here</span>
              <span className="small-prompt">Choose a resume</span>
            </>
          )}
        </div>
        <p id={hint} className="drop-hint">
          {resume ? (
            <>
              {resume.format.toUpperCase()} · {displaySize(resume.file.size)}
              {resume.sample ? ' · 1 page · Fictional sample' : ''}
            </>
          ) : (
            'PDF or DOCX  ·  Up to 5 MB'
          )}
        </p>
        <div className="file-actions">
          <Button
            variant="outline"
            ref={focusRef}
            className={resume ? '' : 'pick-file'}
            aria-invalid={!!error}
            aria-describedby={error ? `${hint} ${issueId}` : hint}
            onClick={open}
          >
            {resume ? 'Replace resume' : 'Upload PDF or DOCX'}
          </Button>
          {(resume || picker.checking) && (
            <Button variant="outline" onClick={onRemove}>
              {resume ? 'Remove resume' : 'Cancel check'}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" id={issueId} className="validation-error">
          {error}
        </p>
      )}
      {!resume && (
        <div className="sample">
          <Button variant="link" onClick={() => void picker.choose(null, true)}>
            Try a sample resume <span aria-hidden="true">↗</span>
          </Button>
        </div>
      )}
    </section>
  )
}
