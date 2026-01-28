import { SystemService } from '../../services/system.service';

export const handlePing = () => {
  const status = SystemService.getStatus();
  return `${status.message}\n\n${status.info}`;
};

export const handleUserInfo = (data: { id: string | number, firstName?: string, username?: string, platform: string }) => {
  return `Ваш профиль:\nID: ${data.id}\nИмя: ${data.firstName || 'Неизвестно'}\nUsername: ${data.username}\nПлатформа: ${data.platform}`;
};