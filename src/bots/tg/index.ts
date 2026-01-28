import { Bot, Keyboard, InlineKeyboard } from 'grammy';
import { handlePing, handleUserInfo } from '../shared/handlers';
import { UserService } from '../../services/user.service';

const userService = new UserService();

export const initTelegram = (token: string) => {
  const bot = new Bot(token);

  const mainKeyboard = new Keyboard()
    .text('Отправить предложение разработчику')
    .resized();

  const updateInlineKeyboard = new InlineKeyboard()
    .text('Обновить информацию', 'update_info');

  bot.command('ping', async (ctx) => {
    if (ctx.from) {
      const user = await userService.findOrCreateUser('TG', ctx.from.id.toString(), ctx.from.username, ctx.from.first_name);
      await userService.logAction(user.id, '/ping');
    }
    await ctx.reply(handlePing());
  });

  bot.command('start', async (ctx) => {
    if (!ctx.from) return;
    const user = await userService.findOrCreateUser('TG', ctx.from.id.toString(), ctx.from.username, ctx.from.first_name);
    await userService.logAction(user.id, '/start');
    await ctx.reply('Вы зарегистрированы!', { reply_markup: mainKeyboard });
  });

  bot.command('userinfo', async (ctx) => {
    if (ctx.from) {
      const user = await userService.findOrCreateUser('TG', ctx.from.id.toString(), ctx.from.username, ctx.from.first_name);
      await userService.logAction(user.id, '/userinfo');
    }
    const info = handleUserInfo({
      id: ctx.from?.id || 0,
      firstName: ctx.from?.first_name,
      username: ctx.from?.username,
      platform: 'Telegram'
    });
    await ctx.reply(info, { reply_markup: updateInlineKeyboard });
  });

  bot.callbackQuery('update_info', async (ctx) => {
    if (!ctx.from) return;
    const user = await userService.findOrCreateUser('TG', ctx.from.id.toString(), ctx.from.username, ctx.from.first_name);
    await userService.logAction(user.id, 'callback:update_info');
    await ctx.answerCallbackQuery('Данные обновлены!');
    
    const info = handleUserInfo({
      id: ctx.from.id,
      firstName: ctx.from.first_name,
      username: ctx.from.username,
      platform: 'Telegram'
    });
    
    const newText = `Данные обновлены!\n\n${info}`;
    
    if (ctx.callbackQuery.message?.text !== newText) {
      await ctx.editMessageText(newText, { reply_markup: updateInlineKeyboard });
    }
  });

  bot.hears('Отправить предложение разработчику', async (ctx) => {
    if (!ctx.from) return;
    const user = await userService.findOrCreateUser('TG', ctx.from.id.toString(), ctx.from.username, ctx.from.first_name);
    await userService.logAction(user.id, 'button:Отправить предложение разработчику');
    
    await userService.setWaitingForSuggestion('TG', ctx.from.id.toString(), true);
    await ctx.reply('Напишите текст одним сообщением для передачи разработчикам\nТакже можно прикреплять фотографию или видеозапись');
  });

  bot.on('message:text', async (ctx) => {
    if (!ctx.from || !ctx.message || !('text' in ctx.message)) return;
    const isWaiting = await userService.isWaitingForSuggestion('TG', ctx.from.id.toString());
    
    if (isWaiting && ctx.message.text && !ctx.message.text.startsWith('/')) {
      const user = await userService.findOrCreateUser('TG', ctx.from.id.toString(), ctx.from.username, ctx.from.first_name);
      await userService.logAction(user.id, `suggestion: ${ctx.message.text}`);
      
      const devId = 8010579993;
      await ctx.api.sendMessage(devId, `Предложение от ${ctx.from.first_name} (ID: ${ctx.from.id}):\n\n${ctx.message.text}`);
      await userService.setWaitingForSuggestion('TG', ctx.from.id.toString(), false);
      return ctx.reply('Ваше предложение успешно отправлено разработчику!');
    }
  });

  bot.catch((err) => {
    const ctx = err.ctx;
    console.error(err.error);
  });

  bot.start().catch(console.error);

  return bot;
};