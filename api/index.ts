import { createApiApp } from '../server/app.ts';

// Vercel Serverless Function entrypoint for /api/* routes
const app = createApiApp();

export default app;
