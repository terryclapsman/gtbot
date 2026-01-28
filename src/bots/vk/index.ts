import { VK, Keyboard } from 'vk-io';
import { handlePing, handleUserInfo } from '../shared/handlers';
import { UserService } from '../../services/user.service';

const userService = new UserService();

export const initVk = (token: string) => {
  const vk = new VK({ token });

  vk.updates.on('message_new', async (context) => {
    if (context.isBot) return;
    const text = context.text?.toLowerCase() || '';

    const mainKeyboard = Keyboard.builder()
      .textButton({ label: 'Отправить предложение разработчику', color: 'positive' })
      .oneTime(false);

    const inlineKeyboard = Keyboard.builder()
      .callbackButton({ label: 'Обновить информацию', payload: { command: 'update_info' }, color: 'secondary' })
      .inline();

    if (text === '/ping') {
      const user = await userService.findOrCreateUser('VK', context.senderId.toString());
      await userService.logAction(user.id, '/ping');
      return context.send(handlePing());
    }

    if (text === '/start' || text === 'начать') {
      const [userProfile] = await vk.api.users.get({ user_ids: [context.senderId], fields: ['screen_name'] });
      const user = await userService.findOrCreateUser('VK', context.senderId.toString(), userProfile.screen_name, userProfile.first_name);
      await userService.logAction(user.id, '/start');
      return context.send(`Вы зарегистрированы!`, { keyboard: mainKeyboard });
    }

    if (text === '/userinfo') {
      const [userProfile] = await vk.api.users.get({ user_ids: [context.senderId], fields: ['screen_name'] });
      const user = await userService.findOrCreateUser('VK', context.senderId.toString(), userProfile.screen_name, userProfile.first_name);
      await userService.logAction(user.id, '/userinfo');
      
      const info = handleUserInfo({
        id: context.senderId,
        firstName: userProfile.first_name,
        username: userProfile.screen_name,
        platform: 'VK'
      });
      
      return context.send(info, { keyboard: inlineKeyboard });
    }

    if (context.text === 'Отправить предложение разработчику') {
      const user = await userService.findOrCreateUser('VK', context.senderId.toString());
      await userService.logAction(user.id, 'button:Отправить предложение разработчику');
      await userService.setWaitingForSuggestion('VK', context.senderId.toString(), true);
      return context.send('Напишите текст одним сообщением для передачи разработчикам\nТакже можно прикреплять фотографию или видеозапись');
    }

    const isWaiting = await userService.isWaitingForSuggestion('VK', context.senderId.toString());
    if (isWaiting && context.text && !text.startsWith('/')) {
      const user = await userService.findOrCreateUser('VK', context.senderId.toString());
      await userService.logAction(user.id, `suggestion: ${context.text}`);
      
      const devId = 688497274;
      const [userProfile] = await vk.api.users.get({ user_ids: [context.senderId] });
      
      await vk.api.messages.send({
        user_id: devId,
        message: `Предложение от [id${context.senderId}|${userProfile.first_name}] (ID: ${context.senderId}):\n\n${context.text}`,
        random_id: Math.floor(Math.random() * 2000000000)
      });
      
      await userService.setWaitingForSuggestion('VK', context.senderId.toString(), false);
      return context.send('Ваше предложение успешно отправлено разработчику!');
    }
  });

  vk.updates.on('message_event', async (context) => {
    if (context.eventPayload?.command === 'update_info') {
      const [userProfile] = await vk.api.users.get({ user_ids: [context.userId], fields: ['screen_name'] });
      const user = await userService.findOrCreateUser('VK', context.userId.toString(), userProfile.screen_name, userProfile.first_name);
      await userService.logAction(user.id, 'callback:update_info');
      
      const info = handleUserInfo({
        id: context.userId,
        firstName: userProfile.first_name,
        username: userProfile.screen_name,
        platform: 'VK'
      });

      const inlineKeyboard = Keyboard.builder()
        .callbackButton({ label: 'Обновить информацию', payload: { command: 'update_info' }, color: 'secondary' })
        .inline();

      await vk.api.messages.sendMessageEventAnswer({
        event_id: context.eventId,
        user_id: context.userId,
        peer_id: context.peerId,
        event_data: JSON.stringify({
          type: 'show_snackbar',
          text: 'Данные обновлены!'
        })
      });

      await vk.api.messages.edit({
        peer_id: context.peerId,
        conversation_message_id: context.conversationMessageId,
        message: `Данные обновлены!\n\n${info}`,
        keyboard: inlineKeyboard
      });
    }
  });

  vk.updates.start().catch(console.error);
  return vk;
};
