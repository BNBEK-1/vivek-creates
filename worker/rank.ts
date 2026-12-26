function tokens(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/\bartificial intelligence\b/g, 'ai')
      .replace(/\bmachine learning\b/g, 'ml')
      .replace(/\b(front|back|full)[ -](end|stack)\b/g, '$1$2')
      .replace(/\b(?:swe|sde)\b/g, 'software engineer')
      .replace(/\b(?:developer|development|engineering)\b/g, 'engineer')
      .replace(/\b(?:internships?|interns?)\b/g, 'intern')
      .replace(
        /\b(?:junior|jr|entry[- ]level|new grad(?:uate)?|graduate|early career)\b/g,
        'entry',
      )
      .replace(
        /\b(?:senior|sr|staff|principal|lead|director|head|manager)\b/g,
        'senior',
      )
      .match(/[a-z+#]+/g) ?? []
  )
}
const facets = [
  'frontend',
  'backend',
  'fullstack',
  'mobile',
  'android',
  'ios',
  'security',
  'data',
  'ai',
  'ml',
  'cloud',
  'platform',
  'devops',
  'web',
  'product',
  'sales',
  'marketing',
  'business',
  'financial',
  'qa',
  'research',
  'design',
]
export function rank(title: string, role: string) {
  const have = new Set(tokens(title)),
    want = new Set(tokens(role))
  if (
    have.has('intern') !== want.has('intern') ||
    (have.has('senior') && (want.has('entry') || want.has('intern'))) ||
    (want.has('senior') && !have.has('senior'))
  )
    return null
  if (/\bmanager\b/i.test(role) && !/\bmanager\b/i.test(title)) return null
  const core = [...want].filter(
    (t) => !['intern', 'entry', 'senior', 'and', 'of', 'for'].includes(t),
  )
  if (!core.length) return null
  let related = false
  if (
    want.has('intern') &&
    (want.has('ai') || want.has('ml')) &&
    ['sales', 'finance', 'marketing', 'product'].some(
      (t) => have.has(t) && !want.has(t),
    )
  )
    return null
  for (const term of core) {
    if (have.has(term)) continue
    if (
      term === 'engineer' &&
      want.has('intern') &&
      (want.has('ai') || want.has('ml')) &&
      (have.has('ml') || have.has('ai')) &&
      !['analyst', 'sales', 'product', 'designer'].some((t) => have.has(t))
    ) {
      related = true
      continue
    }
    if (
      (term === 'ai' && have.has('ml')) ||
      (term === 'ml' && have.has('ai'))
    ) {
      related = true
      continue
    }
    if (
      term === 'software' &&
      have.has('engineer') &&
      [
        'backend',
        'frontend',
        'fullstack',
        'web',
        'mobile',
        'android',
        'ios',
      ].some((t) => have.has(t))
    ) {
      related = true
      continue
    }
    return null
  }
  if (
    have.has('senior') &&
    !want.has('senior') &&
    ['manager', 'director', 'head'].some(
      (t) => title.toLowerCase().includes(t) && !role.toLowerCase().includes(t),
    )
  )
    return null
  if (
    core.length === 1 &&
    facets.includes(core[0]!) &&
    !want.has('intern') &&
    !have.has('engineer')
  )
    return null
  const exact =
    !related && have.size === want.size && [...want].every((t) => have.has(t))
  const level = have.has('senior')
    ? 'Senior title'
    : have.has('intern')
      ? 'Internship'
      : have.has('entry')
        ? 'Entry-level title'
        : 'Level unspecified'
  return {
    score:
      (exact ? 100 : related ? 40 : 70) +
      (have.has('senior') && !want.has('senior') ? -20 : 0) +
      (want.has('entry') && have.has('entry') ? 10 : 0),
    why:
      (exact
        ? 'Same title after alias matching'
        : related
          ? 'Related specialization'
          : 'Shared role terms') +
      ' · ' +
      level,
  }
}
