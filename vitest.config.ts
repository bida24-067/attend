import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts', 'components/**/*.test.ts'],
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.mjs'],
  },
});
