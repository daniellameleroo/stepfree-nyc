// Tells TypeScript about expect(...).toHaveNoViolations() from vitest-axe
import "vitest";
import type { AxeMatchers } from "vitest-axe/matchers";

declare module "vitest" {
  // The type parameter must match vitest's own Matchers<T>, even though we do not use it
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
  interface Matchers<T = unknown> extends AxeMatchers {}
}
