import type { EventRecord } from "./event-data";

/**
 * "17 going" with three overlapping circles that stand in for faces (the demo data has no
 * pictures of people). Hidden when nobody is counted. Styles: .el-going in app/event-card.css.
 */
export default function Going({ event }: { event: EventRecord }) {
  if (!event.sold) return null;
  return (
    <span className="el-going">
      <span className="el-going__faces" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      {event.sold} going
    </span>
  );
}
