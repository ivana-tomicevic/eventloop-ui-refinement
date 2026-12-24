import type { Metadata } from "next";
import EventDetails from "@/components/event-details";
import { demoEvents } from "@/components/demo-events";

type Props = { params: Promise<{ id: string }> };

/** The server only knows the demo events; the ones hosts create live in their browser. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const event = demoEvents.find((e) => String(e.id) === id);
  return event ? { title: event.title, description: event.summary } : { title: "Event" };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <EventDetails id={id} />;
}
