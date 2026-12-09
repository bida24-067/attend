import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  out: './drizzle',
  schema: './db/schema.ts',
  dbCredentials: {
    accountId: process.env.CF_ACCOUNT_ID || '',
    databaseId: process.env.CF_DATABASE_ID || '',
    token: process.env.CF_TOKEN || '',
  },
});