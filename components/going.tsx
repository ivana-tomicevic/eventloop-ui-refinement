import { goingCount, type EventRecord } from "./event-data";

/** Made-up initials for the demo: there are no pictures of the people who go. */
const INITIALS = ["M", "L", "A", "J", "S", "C", "P", "I", "D", "N", "E", "R"];

/**
 * "17 going" with three overlapping avatars, each with an initial. The same event always gets the
 * same three. Hidden when nobody is counted. Styles: .el-going in app/event-card.css.
 */
export default function Going({ event }: { event: EventRecord }) {
  if (!event.sold) return null;
  const first = Number(event.sold) * 5;
  return (
    <span className="el-going">
      <span className="el-going__faces" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i}>{INITIALS[(first + i * 4 + i) % INITIALS.length]}</span>
        ))}
      </span>
      {goingCount(event)} going
    </span>
  );
}
