import type { Source } from './rubric'
import { signature, workSections } from './normalize'
import type { Mention } from './vocabulary'

const verb =
  /^(?:built|created|designed|delivered|implemented|developed|launched|trained|deployed|automated|maintained|led|managed|improved|increased|saved|reduced|grew|cut|lowered|shipped|migrated|wrote|engineered|analyzed|analysed|tested|optimized|optimised|integrated|produced|resolved|coordinated|refactored|supported|configured|drove|streamlined|decreased|processed|published|presented|scaled|secured|boosted|achieved|raised|accelerated|used|using|programmed|operated|contributed to|delivering|building|developing|managing)\b/i
export function action(text: string) {
  const lead = text.replace(/^\s*(?:[•*–—-]|\d+[.)])?\s*(?:I\s+)?/i, '')
  return (
    verb.test(lead) &&
    lead.split(/\s+/).length >= 3 &&
    !/\b(?:never|without|haven't|didn't|did not|not used|no experience)\b/i.test(
      lead,
    )
  )
}
export function workClaim(source: Source, mention: Mention) {
  if (!workSections.has(source.section)) return null
  const start = mention.start
  const left =
    source.text
      .slice(Math.max(0, start - 160), start)
      .split(/[;!?]|\.(?=\s)/)
      .pop() ?? ''
  const claim =
    left + source.text.slice(start, start + 120).split(/[;!?]|\.(?=\s)/)[0]
  // A verb followed only by repetitions of the term is still a list.
  const rest = claim
    .replace(/^\s*(?:[•*–—-]|\d+[.)])?\s*(?:I\s+)?/i, '')
    .replace(verb, '')
    .toLowerCase()
    .replaceAll(mention.hit.toLowerCase(), '')
    .replace(/\b(?:and|or)\b/g, '')
  if (!/\p{L}/u.test(rest)) return null
  const applied =
    action(claim) &&
    verb.test(
      left
        .trim()
        .replace(/^(?:[•*–—-]|\d+[.)])\s*/, '')
        .replace(/^I\s+/i, ''),
    ) &&
    !/\b(?:requirements?|job description|must have|wanted|hiring|looking for)\b/i.test(
      claim,
    )
  return applied ? claim : null
}
export function hasOutput(text: string) {
  return /\b(?:dashboards?|services?|apis?|reports?|queries|query|applications?|apps?|pipelines?|models?|features?|systems?|tests?|components?|databases?|sites?|websites?|tools?|scripts?|products?|platforms?|portals?|workflows?|interfaces?|processes|infrastructure|users?|clients?|costs?|latency|revenue|time|accuracy|errors?|performance|sales|transactions?|data|teams?|documentation|campaigns?|customers?|datasets?|software|traffic|requests?|hours?|defects?|bugs?)\b/i.test(
    text,
  )
}
export function workEntries(rows: Source[]) {
  const distinct = new Map<string, Source>()
  for (const row of rows)
    if (
      workSections.has(row.section) &&
      action(row.text) &&
      hasOutput(row.text)
    ) {
      const key = signature(row.text)
      if (!distinct.has(key)) distinct.set(key, row)
    }
  return [...distinct.values()]
}
