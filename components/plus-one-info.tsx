import { ChevronDown, Lightbulb } from "lucide-react";
import { MEET_EARLY_MIN } from "./event-data";

/**
 * On top of the list with only "Host introduces you" events: the heading, and under it a low pale
 * salmon row with a question. Pressing it opens why these events exist and how it works; closed at
 * first. The text holds for every event in the list, so it names none of them.
 * Styles: .ex-plus-info in app/explore-screen.css.
 */
export default function PlusOneInfo() {
  return (
    <section className="ex-plus-info" aria-labelledby="plus-info-title">
      <h2 id="plus-info-title">
        No <span className="whitespace-nowrap">plus-one</span> needed
      </h2>
      <details className="ex-plus-info__card">
        <summary>
          <Lightbulb aria-hidden="true" />
          <span>No one to go with?</span>
          <ChevronDown aria-hidden="true" className="ex-plus-info__arrow" />
        </summary>
        <div className="ex-plus-info__text">
          <p>
            A good night out shouldn&apos;t depend on whether your friends are free. Come on your
            own and meet people who had the same idea.
          </p>
          <p>
            Tick &ldquo;I&apos;m coming alone&rdquo; when you book. The host meets you{" "}
            {MEET_EARLY_MIN} minutes early, finds you a good spot and introduces you to the others.
          </p>
        </div>
      </details>
    </section>
  );
}
