import { redirect } from "next/navigation";
import { afterSignUp, type LegacyParams } from "@/components/legacy-routes";

/** Older address of "You're all set." */
export default async function Page({ searchParams }: LegacyParams) {
  redirect(afterSignUp(await searchParams));
}
