import type { EventDetail } from "@/data/eventDetails";

const toCalStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const fullAddress = (event: EventDetail) => `${event.venue.name}, ${event.venue.address}`;

export function googleCalendarUrl(event: EventDetail) {
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(event.title)}` +
    `&dates=${toCalStamp(event.startsAt)}/${toCalStamp(event.endsAt)}` +
    `&location=${encodeURIComponent(fullAddress(event))}` +
    `&details=${encodeURIComponent(event.scheduleNote)}`
  );
}

/** Downloads an .ics file for Apple Calendar / Outlook. Client-only. */
export function downloadIcs(event: EventDetail) {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TixOza//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@tixoza`,
    `DTSTAMP:${toCalStamp(new Date().toISOString())}`,
    `DTSTART:${toCalStamp(event.startsAt)}`,
    `DTEND:${toCalStamp(event.endsAt)}`,
    `SUMMARY:${event.title}`,
    `LOCATION:${fullAddress(event)}`,
    `DESCRIPTION:${event.scheduleNote}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${event.id}.ics` });
  a.click();
  URL.revokeObjectURL(url);
}

export function directionsUrl(event: EventDetail) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(event))}`;
}
