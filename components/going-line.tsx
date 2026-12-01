import { eventGoing, type EventRecord } from "./event-data";

/**
 * "38 going · 7 spots left" under the location on Explore cards: three small dots in the
 * illustration colours stand in for faces (demo data has no people). Hidden when nobody is counted.
 */
export default function GoingLine({ event }: { event: EventRecord }) {
  const going = eventGoing(event);
  if (!going) return null;
  return (
    <p className="el-going">
      <span className="el-going__faces" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>{going.going} going</span>
      {going.left !== null && (
        <span className="el-going__left">
          {"· "}
          {going.left === 0
            ? "Sold out"
            : `${going.left} ${going.left === 1 ? "spot" : "spots"} left`}
        </span>
      )}
    </p>
  );
}
