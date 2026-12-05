import 'dotenv/config';
import express from 'express';
import { createApiApp } from './server/app.js';

const PORT = Number(process.env.PORT || 3000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

function startServer() {
  const rootApp = express();
  const { app: apiApp } = createApiApp();

  // Allow requests from the standalone frontend dev server before API routes
  rootApp.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', FRONTEND_ORIGIN);
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  rootApp.use(apiApp);

  rootApp.listen(PORT, '0.0.0.0', () => {
    console.log(`Devs & Bugs API server running on http://localhost:${PORT}`);
  });
}

startServer();
