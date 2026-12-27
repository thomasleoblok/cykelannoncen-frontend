// Compatibility shim for Angular Language Service / template type-checking.
// Some environments emit references to Angular private helpers that are absent in local typings.
import '@angular/core';

declare module '@angular/core' {
  // Internal Angular helper used by generated template type-check blocks.
  // This declaration is type-only and has no runtime impact.
  // eslint-disable-next-line @typescript-eslint/naming-convention
  export function ɵassertType<T>(value: T): T;

  // Internal helper referenced by some Angular template type-checking contexts.
  // eslint-disable-next-line @typescript-eslint/naming-convention
  export function ɵunwrapWritableSignal<T>(value: T): T;
}

export {};
