import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export class SystemService {
  private static readonly startDate = dayjs().tz('Europe/Moscow');

  static getStatus() {
    const now = dayjs().tz('Europe/Moscow');
    const start = this.startDate;
    
    const days = now.diff(start, 'day');
    const formattedDate = start.format('DD-MM-YYYY HH:mm:ss');

    return {
      message: '✅ | Я работаю!',
      info: `Дата запуска: ${formattedDate} [ ${days}d ]`
    };
  }
}