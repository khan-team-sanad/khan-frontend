/**
 * Zod schemas for docs/api-contract.md (P1.15). Mappers in api/mappers/ import from here.
 * The contract test validates every annotated JSON example in the document against these.
 */
export * from './common';
export * from './auth';
export * from './catalog';
export * from './booking';
export * from './roles';
export * from './admin';
export * from './adminBackend';
