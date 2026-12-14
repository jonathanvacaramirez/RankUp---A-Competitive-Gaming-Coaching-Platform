# ADR 0001 — Adopt strict TypeScript

**Status** Accepted

## Context

The coach list and listing card depend on the same data. A change such as storing a formatted price string instead of a number could cause the card to display the currency symbol twice.

## Decision

Use TypeScript for application code, tests, and Vite configuration. Define the coach shape once in [coaches.ts](../../src/data/coaches.ts) and reuse it in component props. Enable strict checking in [tsconfig.json](../../tsconfig.json) and run the compiler before Vite builds the production bundle.

## Consequences

A field rename or incompatible value now fails the build at the affected use sites. Read-only fields also prevent accidental assignment in typed code.

The compiler adds a build step. Developers need to handle potentially missing values, including array lookups. Tests still check rules such as ID uniqueness. Future API responses will need runtime validation before the app can rely on their types.

See the [TypeScript guide](../development/typescript.md) for commands and examples.
