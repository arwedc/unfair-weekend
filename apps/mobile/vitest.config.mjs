import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Gleiche Abkürzung wie in tsconfig.json.
  resolve: { alias: { '@': `${import.meta.dirname}/src` } },
});
