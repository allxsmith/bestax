/** The address that opens the contact form on a topic, already asking about something. */
export const askAbout = (topic: string, about: string) =>
  `/contact?${new URLSearchParams({ topic, about }).toString()}`;
