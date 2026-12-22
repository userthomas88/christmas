import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    // 纯逻辑单测（落位、迁移、索引收敛），不需要 DOM
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
