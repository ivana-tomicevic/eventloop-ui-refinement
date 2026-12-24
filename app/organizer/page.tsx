import MyEventsPage from "@/components/my-events-page";

export const metadata = { title: "My events" };

/** The organizer's home is their event list (stats on top). */
export default function OrganizerPage() {
  return <MyEventsPage />;
}
