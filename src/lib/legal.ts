/**
 * Facts about who runs BitByBit, used by /privacy and /terms.
 *
 * Only the owner can supply these, so nothing is guessed: while a value is null the pages say
 * something true without it. Fill them in here (the repository and site are public, so use a contact
 * address you're happy to publish) and both pages update.
 */
export const LEGAL: {
  /** The person or business that operates BitByBit. */
  operator: string | null;
  contactEmail: string | null;
  /** Governing law, e.g. "the State of New York, USA". */
  governingLaw: string | null;
} = {
  operator: null,
  contactEmail: null,
  governingLaw: null,
};
