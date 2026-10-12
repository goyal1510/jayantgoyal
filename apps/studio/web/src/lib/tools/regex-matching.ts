/** Bounded result collection; callers must execute untrusted patterns in a timed worker. */
export function matchRegex(pattern: string, text: string, flags: string) {
  const regex = new RegExp(pattern, flags);
  const matches: string[] = [];
  let found: RegExpExecArray | null;
  while ((found = regex.exec(text))) {
    matches.push(found[0]);
    if (!regex.global || matches.length >= 500) break;
    if (!found[0].length) {
      const point = text.codePointAt(regex.lastIndex);
      regex.lastIndex += (regex.unicode || flags.includes("v")) && point !== undefined && point > 0xffff ? 2 : 1;
    }
  }
  return { matches, truncated: matches.length >= 500 };
}
