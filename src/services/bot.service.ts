import { UserService } from './user.service';

export class BotService {
  private userService = new UserService();

  async processIncomingMessage(platform: any, externalId: string, text: string) {
    const user = await this.userService.findOrCreateUser(platform, externalId);
    const isBanned = await this.userService.isUserBanned(user.id);

    if (isBanned) {
      return { allowed: false, reason: 'заблокирован' };
    }
    
    await this.userService.logAction(user.id, text);
    
    return { allowed: true, user };
  }
}