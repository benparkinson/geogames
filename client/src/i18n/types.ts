/**
 * The type a translation must have: the same keys as the English messages, and for a function the same parameters,
 * but with `string` in place of each literal text, so `de.ts` and `fr.ts` are checked by `tsc`.
 */
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : T extends readonly unknown[]
      ? { readonly [K in keyof T]: Widen<T[K]> }
      : { -readonly [K in keyof T]: Widen<T[K]> };
