import 'dotenv/config';

export const CONFIG = {
  PORT: process.env.PORT || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  TOKENS: {
    TELEGRAM: process.env.TELEGRAM_TOKEN || '',
    VK: process.env.VK_TOKEN || '',
    DISCORD: process.env.DISCORD_TOKEN || '',
  },
  CACHE_TTL: 600,
};