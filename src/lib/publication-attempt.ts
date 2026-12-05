export interface PublicationAttempt {
  slug: string;
  manageToken: string;
}

/** One secure credential pair per user-approved publication, reused on retry. */
export function newPublicationAttempt(): PublicationAttempt {
  const random = (bytes: number) =>
    btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  return { slug: random(12), manageToken: random(24) };
}
