import { useEffect, useRef, useState } from 'react'
import { Button, Input, Select } from '@/components/ui/controls'
import { displaySize } from '@/features/resume-parser/fileSelection'
import type { ExportSettings, ResumeDocument } from '@/types/workflow'
import { localExportService, triggerLocalDownload } from './service'
import {
  clampFontSize,
  clampMarginMm,
  filterExportSections,
  hasExportableContent,
  sanitizeFilename,
  TEMPLATE_STYLES,
} from './templates'

interface Props {
  document: ResumeDocument
  defaultFilename?: string
}

type ExportState =
  | { status: 'idle' }
  | { status: 'generating' }
  | { status: 'done'; filename: string; bytes: number }
  | { status: 'error'; message: string }

export function ExportPanel({
  document: doc,
  defaultFilename = 'resume',
}: Props) {
  const [settings, setSettings] = useState<ExportSettings>({
    template: 'Classic',
    size: 11,
    margin: 18,
    filename: defaultFilename,
    format: 'PDF',
  })
  const [state, setState] = useState<ExportState>({ status: 'idle' })
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [doc, settings])

  const style = TEMPLATE_STYLES[settings.template]
  const safeName = sanitizeFilename(settings.filename, settings.format)
  const incomplete = doc.sections.some(
    (section) => !section.title.trim() && section.entries.some((e) => e.trim()),
  )
  const sections = incomplete ? [] : filterExportSections(doc)
  const exportable = !incomplete && hasExportableContent(doc)

  async function handleDownload() {
    if (!exportable) {
      setState({
        status: 'error',
        message: 'Add at least one section and entry before exporting.',
      })
      return
    }

    controller.current?.abort()
    const task = new AbortController()
    controller.current = task
    setState({ status: 'generating' })

    try {
      const blob = await localExportService.generate(doc, settings, task.signal)
      if (task.signal.aborted) return
      if (!blob || blob.size === 0) {
        throw new Error('Generated file was empty.')
      }
      const downloadedName = triggerLocalDownload(
        blob,
        settings.filename,
        settings.format,
      )
      setState({
        status: 'done',
        filename: downloadedName,
        bytes: blob.size,
      })
    } catch (error) {
      if (task.signal.aborted) {
        setState({ status: 'idle' })
        return
      }
      setState({
        status: 'error',
        message:
          error instanceof Error && error.message.startsWith('This PDF font')
            ? 'PDF cannot preserve some characters in your document. Choose DOCX to keep the original text.'
            : `Could not generate ${settings.format} locally. Check your entries or try the other format.`,
      })
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2" aria-label="Export resume panel">
      <div className="card space-y-3 p-4">
        {incomplete && (
          <p role="alert">
            Add the missing section title in Edit to keep all entries in the
            download.
          </p>
        )}
        <div>
          <h4 className="text-sm font-semibold">Export settings</h4>
          <p className="text-xs text-muted-foreground">
            Single-column A4 · Generated locally · Accepted changes only.
          </p>
        </div>

        <fieldset
          disabled={state.status === 'generating'}
          className="space-y-2"
        >
          <legend className="text-xs font-semibold">Template</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(['Classic', 'Modern', 'Minimal'] as const).map((tpl) => {
              const info = TEMPLATE_STYLES[tpl]
              const active = settings.template === tpl
              return (
                <Button
                  key={tpl}
                  variant={active ? 'primary' : 'outline'}
                  aria-pressed={active}
                  aria-describedby={`tpl-desc-${tpl}`}
                  onClick={() =>
                    setSettings((prev) => ({ ...prev, template: tpl }))
                  }
                >
                  {info.label}
                </Button>
              )
            })}
          </div>
          {(['Classic', 'Modern', 'Minimal'] as const).map((tpl) => (
            <p
              key={tpl}
              id={`tpl-desc-${tpl}`}
              className={
                settings.template === tpl
                  ? 'text-xs text-muted-foreground'
                  : 'sr-only'
              }
            >
              {TEMPLATE_STYLES[tpl].description}
            </p>
          ))}
        </fieldset>

        <fieldset
          disabled={state.status === 'generating'}
          className="grid gap-3 sm:grid-cols-2"
        >
          <label className="space-y-1 text-xs font-medium">
            Format
            <Select
              aria-label="Export format"
              value={settings.format}
              onChange={(e) => {
                const format = e.target.value === 'DOCX' ? 'DOCX' : 'PDF'
                setSettings((prev) => ({ ...prev, format }))
                setState({ status: 'idle' })
              }}
            >
              <option value="PDF">PDF (A4 selectable text)</option>
              <option value="DOCX">DOCX (Word compatible)</option>
            </Select>
          </label>

          <label className="space-y-1 text-xs font-medium">
            Filename
            <Input
              aria-label="Export filename"
              value={settings.filename}
              onChange={(e) => {
                setSettings((prev) => ({ ...prev, filename: e.target.value }))
                setState({ status: 'idle' })
              }}
              placeholder="resume"
            />
          </label>

          <label className="space-y-1 text-xs font-medium">
            Font size ({clampFontSize(settings.size)} pt)
            <Input
              type="number"
              min={9}
              max={13}
              step={0.5}
              aria-label="Export font size"
              value={settings.size}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  size: Number(e.target.value) || 11,
                }))
              }
            />
          </label>

          <label className="space-y-1 text-xs font-medium">
            Margins ({clampMarginMm(settings.margin)} mm)
            <Input
              type="number"
              min={10}
              max={30}
              step={1}
              aria-label="Export margin"
              value={settings.margin}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  margin: Number(e.target.value) || 18,
                }))
              }
            />
          </label>
        </fieldset>

        <p className="text-xs text-muted-foreground">
          File will save as: <strong>{safeName}</strong>
        </p>

        <Button
          variant="primary"
          className="w-full"
          disabled={!exportable || state.status === 'generating'}
          onClick={() => void handleDownload()}
        >
          {state.status === 'generating'
            ? `Generating ${settings.format}…`
            : `Download ${settings.format}`}
        </Button>

        {state.status === 'done' && (
          <p role="status" className="text-xs font-medium">
            Download requested for {state.filename} ({displaySize(state.bytes)}
            ). Generated locally.
          </p>
        )}

        {state.status === 'error' && (
          <p role="alert" className="validation-error text-xs">
            {state.message}
          </p>
        )}
      </div>

      {/* Live A4 Preview */}
      <article
        className="card space-y-3 p-5 export-paper"
        aria-label="Export A4 preview"
        style={{
          fontFamily:
            settings.template === 'Classic'
              ? 'Georgia, serif'
              : 'Inter, system-ui, sans-serif',
          fontSize: `${clampFontSize(settings.size)}pt`,
          padding: `${Math.round(clampMarginMm(settings.margin) * 1.1)}px`,
        }}
      >
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {settings.template} · A4 content preview · Page breaks may differ
        </p>
        {sections.map((section, sIdx) => {
          const isHeader =
            sIdx === 0 && section.title.toLowerCase() === 'header'
          return (
            <section key={`${section.title}-${sIdx}`} className="space-y-1">
              {!isHeader && (
                <h4
                  className="font-bold"
                  style={{
                    color: style.headingColor,
                    borderBottom: style.hasRule
                      ? `1px solid ${style.headingColor}`
                      : 'none',
                    textTransform: style.uppercaseHeadings
                      ? 'uppercase'
                      : 'none',
                    paddingBottom: style.hasRule ? '2px' : 0,
                  }}
                >
                  {section.title}
                </h4>
              )}
              {section.entries.map((entry, eIdx) => (
                <p
                  key={eIdx}
                  className="break-words"
                  style={{
                    fontWeight: isHeader && eIdx === 0 ? 700 : 400,
                    fontSize:
                      isHeader && eIdx === 0
                        ? `${clampFontSize(settings.size) + 5}pt`
                        : undefined,
                    color:
                      isHeader && eIdx === 0
                        ? style.headingColor
                        : style.bodyColor,
                  }}
                >
                  {entry}
                </p>
              ))}
            </section>
          )
        })}
      </article>
    </div>
  )
}
