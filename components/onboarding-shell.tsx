import type { ReactNode } from "react";
import Wordmark from "./wordmark";

/**
 * Shared frame: one white card centred on the page. By default a small logo sits top left
 * (auth, host profile); `header` replaces it with a real header (the booking steps).
 * Styles: app/onboarding.css (.el-shell).
 */
export default function OnboardingShell({
  labelledBy,
  className = "",
  header,
  children,
}: {
  labelledBy?: string;
  className?: string;
  header?: ReactNode;
  children?: ReactNode;
}) {
  const card = children && (
    <section
      className={"el-shell__card " + className}
      aria-labelledby={labelledBy}
    >
      {children}
    </section>
  );
  return (
    <main className={"el-shell" + (header ? " el-shell--header" : "")}>
      {header ?? (
        <a className="el-nav__logo el-shell__logo" href="/">
          <span className="el-nav__mark" aria-hidden="true">
            e
          </span>
          <span className="el-nav__wordmark">
            <Wordmark />
          </span>
        </a>
      )}
      {card}
    </main>
  );
}
