import { redirect } from "next/navigation";
import { afterSignUp, type LegacyParams } from "@/components/legacy-routes";

/** Old "Make it yours." step: vibes are now picked on Explore. */
export default async function Page({ searchParams }: LegacyParams) {
  redirect(afterSignUp(await searchParams));
}
