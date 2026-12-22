const NAMES: [pattern: RegExp, name: (match: RegExpMatchArray) => string][] = [
  [/^https:\/\/linear\.app\/[^/]+\/issue\/([A-Z]+-\d+)/i, ([, id]) => id.toUpperCase()],
  [/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)/, ([, number]) => `PR #${number}`],
  [/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/(\d+)/, ([, number]) => `Issue #${number}`],
  [/^https:\/\/[^/]+\.slack\.com\//, () => 'Slack'],
  [/^https:\/\/app\.frontapp\.com\//, () => 'Front'],
  [/^https:\/\/(?:www\.)?figma\.com\//, () => 'Figma'],
]

export const findUrls = (text: string): string[] => [
  ...new Set((text.match(/https?:\/\/[^\s<>"]+/g) ?? []).filter((url) => URL.canParse(url))),
]

/** What a link is called until someone names it. */
export const nameOfUrl = (url: string): string => {
  for (const [pattern, name] of NAMES) {
    const match = url.match(pattern)
    if (match) return name(match)
  }
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url
}

export const makeLinks = (urls: string[]) =>
  urls.map((url) => ({ id: crypto.randomUUID(), url, label: '', checkedAt: '' }))
