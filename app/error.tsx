"use client";
import OnboardingShell from "@/components/onboarding-shell";

/**
 * Any page that crashes while it renders. The same card as "Page not found", but with only a logo on
 * top: the full header reads the same browser storage that may have caused the crash.
 * "Try again" loads the page anew. Next's own retry() keeps a script that failed to load as failed;
 * the filters are in the address, so nothing gets lost.
 */
export default function PageError() {
  return (
    <OnboardingShell labelledBy="error-title">
      <div className="el-empty" role="alert">
        <h1 id="error-title">That didn&apos;t load</h1>
        <p>Something broke on our side. Give it another go.</p>
        <div className="el-error__actions">
          <button type="button" className="el-empty__cta" onClick={() => window.location.reload()}>
            Try again
          </button>
          <a className="el-shell__skip" href="/">
            Back to Explore
          </a>
        </div>
      </div>
    </OnboardingShell>
  );
}
