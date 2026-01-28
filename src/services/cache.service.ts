import { RedisService } from './redis.service';

const redis = new RedisService();

export class CacheService {
  static async get<T>(key: string): Promise<T | null> {
    return await redis.get(key);
  }

  static async set(key: string, value: any, ttl?: number): Promise<void> {
    await redis.set(key, value, ttl);
  }

  static async delete(key: string): Promise<void> {
    await redis.del(key);
  }
}