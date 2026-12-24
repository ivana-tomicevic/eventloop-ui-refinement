import { redirect } from "next/navigation";
import { afterSignUp, type LegacyParams } from "@/components/legacy-routes";

/** Old "You're all set." screen. Sign up now goes straight on, so old links do too. */
export default async function Page({ searchParams }: LegacyParams) {
  redirect(afterSignUp(await searchParams));
}
