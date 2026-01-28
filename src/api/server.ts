import express from 'express';
import rateLimit from 'express-rate-limit';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import userRoutes from './routes/user.routes';
import { errorHandler } from './middleware/error.middleware';
import { CONFIG } from '../config';

dayjs.extend(utc);
dayjs.extend(timezone);

const app = express();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Слишком много запросов.' }
});

app.use(express.json());
app.use(limiter);

export const startApi = (bots: any) => {
  app.set('bots', bots); 

  app.use('/', userRoutes);

  app.get('/ping', (req, res) => {
    res.json({ 
      status: '200', 
      uptime: process.uptime().toFixed(2) + 's',
      timestamp: dayjs().tz('Europe/Moscow').format('YYYY-MM-DD HH:mm:ss')
    });
  });

  app.use(errorHandler);

  const PORT = CONFIG.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`сервер доступен - http://localhost:${PORT}`);
  });
};

export default app;