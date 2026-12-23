/** "Spanish & English" -> "ES · EN", "English with Spanish subtitles" -> "EN · ES subs". */
const shorten = (language: string) =>
  language
    .replace(/Spanish/gi, "ES")
    .replace(/English/gi, "EN")
    .replace(/ with (.*) subtitles/i, " · $1 subs")
    .replace(/\s*(?:&|,| and )\s*/g, " · ");

/** The event's language as short codes on photos; screen readers and the tooltip get the full words. */
export default function LanguageCode({ language, className }: { language: string; className: string }) {
  return (
    <span className={className} title={language}>
      <span aria-hidden="true">{shorten(language)}</span>
      <span className="sr-only">{language}</span>
    </span>
  );
}
