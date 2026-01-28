import { createClient } from 'redis';

export class RedisService {
  private client;

  constructor() {
    this.client = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6370'
    });
    this.client.on('error', () => {});
    this.client.connect().catch(() => {});
  }

  async get(key: string) {
    const data = await this.client.get(key);
    return data ? JSON.parse(data) : null;
  }

  async set(key: string, value: any, ttl = 3600) {
    await this.client.set(key, JSON.stringify(value), {
      EX: ttl
    });
  }

  async del(key: string) {
    await this.client.del(key);
  }
}