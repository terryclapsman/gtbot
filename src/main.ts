import * as dotenv from 'dotenv';
import { initTelegram } from './bots/tg';
import { initVk } from './bots/vk';
import { initDiscord } from './bots/ds';
import { startApi } from './api/server';
import { initDB } from './database/client';

dotenv.config();

async function bootstrap() {
  try {
    const requiredEnv = ['TELEGRAM_TOKEN', 'VK_TOKEN', 'DISCORD_TOKEN', 'DISCORD_CLIENT_ID'];
    const missingEnv = requiredEnv.filter(key => !process.env[key]);

    if (missingEnv.length > 0) {
      console.error('проверь .env чет не хватает');
      missingEnv.forEach(key => console.error(`   - ${key}`));
      process.exit(1);
    }

    await initDB();

    const tg = process.env.TELEGRAM_TOKEN 
      ? initTelegram(process.env.TELEGRAM_TOKEN) 
      : undefined;

    const vk = process.env.VK_TOKEN 
      ? initVk(process.env.VK_TOKEN) 
      : undefined;

    const ds = (process.env.DISCORD_TOKEN && process.env.DISCORD_CLIENT_ID)
      ? initDiscord(process.env.DISCORD_TOKEN, process.env.DISCORD_CLIENT_ID)
      : undefined;

    startApi({ tg, vk, ds });

    console.log('Система в полном порядке чувак');
  } catch (error) {
    console.error('Ошибка при запуске:', error);
    process.exit(1);
  }
}

bootstrap();