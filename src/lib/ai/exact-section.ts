export function requestedSection(query: string) {
  return /\bsection\s+(\d+[a-z]?)\b/i.exec(query)?.[1];
}

export function namedSource(query: string, titles: string[]) {
  const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const question = " " + normalize(query) + " ";
  const matches = [...new Set(titles)].filter(title => {
    const base = normalize(title.split(/\s[-–]\s/)[0].replace(/\s+\d{4}\b.*$/, ""));
    return base.length >= 6 && question.includes(" " + base + " ");
  });
  return matches.length === 1 ? matches[0] : undefined;
}

// Match a numbered provision at a paragraph boundary, never a cross-reference.
// Require a complete substantive sentence before the next numbered provision.
export function sectionExcerpt(text: string, section: string) {
  if (!/^\d+[a-z]?$/i.test(section)) return;
  const heading = new RegExp("(?:^|\\n|[.!?]\\s+|\\s{3,})(?:section\\s+)?" + section + "\\.\\s+", "i");
  const match = heading.exec(text);
  if (!match) return;
  const body = text.slice(match.index + match[0].length).split(/(?:\s{2,}|(?<=[.!?])\s+)(?:section\s+)?\d+[a-z]?\.\s+/i)[0].trim();
  const sentence = /^([\s\S]{20,1500}?[.!?])(?:\s|$)/.exec(body)?.[1];
  if (!sentence || /\.{2,}/.test(sentence) || sentence.split(/\s+/).length < 8) return;
  return section + ". " + sentence.replace(/\s+/g, " ");
}
