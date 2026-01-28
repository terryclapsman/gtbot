import { 
  Client, 
  GatewayIntentBits, 
  Partials, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  REST, 
  Routes, 
  SlashCommandBuilder, 
  MessageFlags 
} from 'discord.js';
import { handlePing, handleUserInfo } from '../shared/handlers';
import { UserService } from '../../services/user.service';

const userService = new UserService();

export const initDiscord = async (token: string, clientId: string) => {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
    partials: [Partials.Channel]
  });

  const commands = [
    new SlashCommandBuilder().setName('start').setDescription('Регистрация в БД'),
    new SlashCommandBuilder().setName('ping').setDescription('Проверка статуса'),
    new SlashCommandBuilder().setName('userinfo').setDescription('Данные профиля'),
  ].map(command => command.toJSON());

  const rest = new REST({ version: '10' }).setToken(token);

  try {
    await rest.put(Routes.applicationCommands(clientId), { body: commands });
  } catch (error) {}

  client.on('interactionCreate', async (interaction) => {
    const externalId = interaction.user.id;
    const username = interaction.user.username;
    const firstName = interaction.user.globalName || username;

    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'start') {
        await userService.findOrCreateUser('DS', externalId, username, firstName);
        
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('send_suggestion')
            .setLabel('Отправить предложение разработчику')
            .setStyle(ButtonStyle.Success)
        );

        await interaction.reply({ 
          content: 'Вы успешно зарегистрированы в системе!', 
          components: [row], 
          flags: [MessageFlags.Ephemeral] 
        });
      }

      if (interaction.commandName === 'ping') {
        const user = await userService.findOrCreateUser('DS', externalId, username, firstName);
        await userService.logAction(user.id, '/ping');
        await interaction.reply({ 
          content: handlePing(), 
          flags: [MessageFlags.Ephemeral] 
        });
      }

      if (interaction.commandName === 'userinfo') {
        const user = await userService.findOrCreateUser('DS', externalId, username, firstName);
        await userService.logAction(user.id, '/userinfo');
        
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('update_info')
            .setLabel('Обновить информацию')
            .setStyle(ButtonStyle.Secondary)
        );

        const info = handleUserInfo({
          id: externalId,
          firstName,
          username,
          platform: 'Discord'
        });
        
        await interaction.reply({ 
          content: info, 
          components: [row], 
          flags: [MessageFlags.Ephemeral] 
        });
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId === 'update_info') {
        const user = await userService.findOrCreateUser('DS', externalId, username, firstName);
        await userService.logAction(user.id, 'callback:update_info');
        
        const info = handleUserInfo({
          id: externalId,
          firstName,
          username,
          platform: 'Discord'
        });
        
        await interaction.update({ 
          content: `Данные обновлены!\n\n${info}`,
          components: interaction.message.components as any
        });
      }

      if (interaction.customId === 'send_suggestion') {
        const user = await userService.findOrCreateUser('DS', externalId, username, firstName);
        await userService.logAction(user.id, 'button:send_suggestion');
        await userService.setWaitingForSuggestion('DS', externalId, true);
        await interaction.reply({ 
          content: 'Напишите текст одним сообщением для передачи разработчикам\nТакже можно прикреплять фотографию или видеозапись', 
          flags: [MessageFlags.Ephemeral] 
        });
      }
    }
  });

  client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const isWaiting = await userService.isWaitingForSuggestion('DS', message.author.id);
    if (isWaiting && message.content) {
      const user = await userService.findOrCreateUser('DS', message.author.id, message.author.username, message.author.displayName);
      await userService.logAction(user.id, `suggestion: ${message.content}`);
      
      await message.reply('Ваше предложение принято!');
      await userService.setWaitingForSuggestion('DS', message.author.id, false);
    }
  });

  client.login(token).catch(() => {});
  return client;
};