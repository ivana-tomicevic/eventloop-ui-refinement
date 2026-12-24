/** The old onboarding routes (/welcome, /onboarding, /onboarding/done, /all-set) redirect to where sign up leads now. */
import { safeNext } from "./auth";

type Query = Record<string, string | string[] | undefined>;
export type LegacyParams = { searchParams: Promise<Query> };

/** ?host=1 -> the host profile, ?as=host -> the organizer's events, otherwise ?next=/path or Explore. */
export function afterSignUp(q: Query) {
  if (q.host === "1") return "/organizer/setup";
  if (q.as === "host") return "/organizer";
  return safeNext(Array.isArray(q.next) ? q.next[0] : q.next);
}
