import express from 'express';
import cors from 'cors';
import { initDB } from './database/db.js';
import apiRouter from './routes/api.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS with default settings (allow all origins for local testing)
app.use(cors());

// Parse incoming requests with JSON payloads
app.use(express.json());

// Initialize Database Schema on start
const startServer = async () => {
  try {
    await initDB();
    
    // Serve basic API index message
    app.get('/', (req, res) => {
      res.json({
        name: 'Shop Floor Labour Tracking API',
        version: '1.0.0',
        status: 'online',
        timestamp: new Date().toISOString()
      });
    });

    // Mount API endpoints
    app.use('/api', apiRouter);

    // Global 404 Route handler
    app.use((req, res, next) => {
      res.status(404).json({ error: 'Endpoint not found' });
    });

    // Global Error Handler
    app.use((err, req, res, next) => {
      console.error('Unhandled Server Error:', err);
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    });

    app.listen(PORT, () => {
      console.log(`========================================================`);
      console.log(`SERVER RUNNING ON PORT: http://localhost:${PORT}`);
      console.log(`========================================================`);
    });
  } catch (error) {
    console.error('Server failed to start:', error);
    process.exit(1);
  }
};

startServer();
