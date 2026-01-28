import { pool, redis } from '../database/client';

export type Platform = 'TG' | 'VK' | 'DS';

export class UserService {
  private readonly CACHE_TTL = 600;

  async findOrCreateUser(platform: Platform, externalId: string, username?: string, firstName?: string) {
    await pool.execute(
      `INSERT INTO users (platform, externalId, username, firstName) 
       VALUES (?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE username = VALUES(username), firstName = VALUES(firstName)`,
      [platform, externalId, username || null, firstName || null]
    );

    const [rows]: any = await pool.execute(
      'SELECT * FROM users WHERE platform = ? AND externalId = ?',
      [platform, externalId]
    );

    return rows[0];
  }

  async getAllUsers() {
    const [rows] = await pool.execute('SELECT * FROM users');
    return rows;
  }

  async logAction(userId: number, command: string) {
    const [result] = await pool.execute(
      'INSERT INTO action_log (userId, command) VALUES (?, ?)',
      [userId, command]
    );
    
    await redis.del(`logs:${userId}`);
    
    return result;
  }

  async isUserBanned(userId: number): Promise<boolean> {
    const cacheKey = `ban:${userId}`;
    
    const cachedBan = await redis.get(cacheKey);
    if (cachedBan !== null) {
      return cachedBan === 'true';
    }

    const [rows]: any = await pool.execute(
      'SELECT id FROM user_bans WHERE userId = ?',
      [userId]
    );

    const isBanned = rows.length > 0;
    
    await redis.set(cacheKey, String(isBanned), 'EX', this.CACHE_TTL);

    return isBanned;
  }

  async unbanUser(userId: number) {
    await pool.execute(
      'DELETE FROM user_bans WHERE userId = ?',
      [userId]
    );
    
    await redis.del(`ban:${userId}`);
  }

  async getUserRole(userId: number): Promise<string> {
    const cacheKey = `role:${userId}`;
    
    const cachedRole = await redis.get(cacheKey);
    if (cachedRole) return cachedRole;

    const [rows]: any = await pool.execute(
      'SELECT role FROM accesses WHERE userId = ?',
      [userId]
    );

    const role = rows[0]?.role || 'user';
    
    await redis.set(cacheKey, role, 'EX', this.CACHE_TTL);
    
    return role;
  }

  async setWaitingForSuggestion(platform: Platform, externalId: string, status: boolean) {
    const key = `waiting_suggestion:${platform}:${externalId}`;
    if (status) {
      await redis.set(key, 'true', 'EX', 300);
    } else {
      await redis.del(key);
    }
  }

  async isWaitingForSuggestion(platform: Platform, externalId: string): Promise<boolean> {
    const key = `waiting_suggestion:${platform}:${externalId}`;
    const val = await redis.get(key);
    return val === 'true';
  }
}