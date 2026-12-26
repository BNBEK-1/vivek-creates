import { Parser } from 'htmlparser2'
import { decodeHTML } from 'entities'
import { occurrences } from '../src/features/resume-analysis/vocabulary'

export function plain(html: string) {
  let out = '',
    skip = 0
  const blocked = new Set([
    'script',
    'style',
    'template',
    'svg',
    'iframe',
    'object',
    'noscript',
  ])
  const blocks = new Set([
    'p',
    'li',
    'div',
    'tr',
    'br',
    'hr',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'section',
    'ul',
    'ol',
  ])
  const parser = new Parser({
    onopentag(tag) {
      if (blocked.has(tag)) skip++
      if (!skip && blocks.has(tag)) out += '\n'
    },
    ontext(s) {
      if (!skip) out += s
    },
    onclosetag(tag) {
      if (blocked.has(tag)) skip--
      if (!skip && blocks.has(tag)) out += '\n'
    },
  })
  parser.end(/&lt;\/?[a-z]/i.test(html) ? decodeHTML(html) : html)
  return out
    .replace(/(?![\t\n])[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .split('\n')
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}
export function excerpts(description: string) {
  const lines = description.split('\n')
  const labels = [
    ['Responsibilities', /responsibilities|what you.ll do|you will|your role/i],
    ['Required skills', /required skills|must[- ]have|requirements/i],
    ['Preferred skills', /preferred|nice to have|bonus points/i],
    [
      'Qualifications',
      /qualifications|what you.ll bring|what we.re looking for/i,
    ],
    ['Experience', /\b(?:experience|years?)\b/i],
    ['Education', /\b(?:degree|education|bachelor|master.s|diploma|ph\.?d)\b/i],
  ] as const
  const sections: { label: string; text: string }[] = labels.flatMap(
    ([label, re]) => {
      const i = lines.findIndex((l) => re.test(l))
      if (i === -1) return []
      const text = lines
        .slice(i, i + (lines[i]!.length < 55 ? 3 : 1))
        .join('\n')
      return text.length <= 1500 ? [{ label, text }] : []
    },
  )
  const tech = [
    ...new Set(
      Array.from(occurrences('Job', 1, description), ([, m]) => m.hit),
    ),
  ]
  if (tech.length)
    sections.push({
      label: 'Terms in the posting',
      text: tech.slice(0, 20).join(', '),
    })
  return sections
}
