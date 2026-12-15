import { SKIN_NAMES, type SkinName } from "./types";

/**
 * Which build this is. free: what the public release ships. pro: reserved for a later paid tier.
 * development: everything, including skins still being tried out.
 */
export const EDITIONS = ["free", "pro", "development"] as const;
export type Edition = (typeof EDITIONS)[number];

/** The lowest edition each skin appears in. A new skin starts as development until it is ready to ship. */
export const SKIN_EDITIONS: Record<SkinName, Edition> = {
  note: "free",
  worksheet: "free",
  cards: "free",
  mint: "pro",
  editorial: "pro",
  pastel: "pro",
  comic: "pro",
  sketch: "pro",
  form: "pro",
  doodle: "pro",
};

/** Set by esbuild's `define` from the EDITION environment variable at build time; absent under tests. */
declare const __LC_EDITION__: string | undefined;

export function toEdition(value: unknown): Edition | undefined {
  return (EDITIONS as readonly unknown[]).includes(value) ? (value as Edition) : undefined;
}

/** The edition this bundle was built as. Unbuilt code (tests, type checks) sees every skin. */
export const EDITION: Edition = toEdition(typeof __LC_EDITION__ === "string" ? __LC_EDITION__ : undefined) ?? "development";

/** The skins an edition offers, in the order of SKIN_NAMES. */
export function skinsFor(edition: Edition): SkinName[] {
  const rank = EDITIONS.indexOf(edition);
  return SKIN_NAMES.filter((s) => EDITIONS.indexOf(SKIN_EDITIONS[s]) <= rank);
}
