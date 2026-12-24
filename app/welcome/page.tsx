import { redirect } from "next/navigation";
import { afterSignUp, type LegacyParams } from "@/components/legacy-routes";

/** Old "How will you use Eventloop?" screen. */
export default async function Page({ searchParams }: LegacyParams) {
  redirect(afterSignUp(await searchParams));
}
