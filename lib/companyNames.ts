interface CompanySource {
  companyName?: string
  organization?: string
}

/** Remove invisible characters and collapse irregular spacing (e.g. from Excel or PDF text). */
export function cleanCompanyName(name: string): string {
  return name.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim()
}

/** Names with the same key are the same company, regardless of case or spacing. */
export function companyNameKey(name: string): string {
  return cleanCompanyName(name).toLowerCase()
}

const startsLowercase = (name: string) => /^\p{Ll}/u.test(name)

/** Merge spelling variants into one entry, preferring a capitalized spelling. */
export function dedupeCompanyNames(names: Iterable<string>): string[] {
  const byKey = new Map<string, string>()
  for (const raw of names) {
    const name = cleanCompanyName(raw)
    if (!name) continue
    const key = companyNameKey(name)
    const existing = byKey.get(key)
    if (!existing || (startsLowercase(existing) && !startsLowercase(name))) {
      byKey.set(key, name)
    }
  }
  return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b))
}

function addNames(names: Set<string>, value?: string) {
  if (!value?.trim()) return
  for (const part of value.split(',')) {
    const trimmed = part.trim()
    if (trimmed) names.add(trimmed)
  }
}

export function collectCompanyNames(sources: CompanySource[]): string[] {
  const names = new Set<string>()

  for (const source of sources) {
    addNames(names, source.companyName)
    addNames(names, source.organization)
  }

  return dedupeCompanyNames(names)
}
