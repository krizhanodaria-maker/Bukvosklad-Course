import express from 'express';
import cors from 'cors';
import gameRoutes from './routes/gameRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.send('Bukvosklad server is running');
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bukvosklad-server',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/game', gameRoutes);

export default app;