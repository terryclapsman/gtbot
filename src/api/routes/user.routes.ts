import { Router } from 'express';
import { UserService, Platform } from '../../services/user.service';

const router = Router();
const userService = new UserService();

router.get('/users', async (req, res) => {
  try {
    const users = await userService.getAllUsers();
    res.json(users);
  } catch (error: any) {
    console.error(error.message);
    res.status(500).json({details: error.message });
  }
});

router.post('/message', async (req, res) => {
  try {
    const { platform, externalId, text } = req.body;
    
    const bots = req.app.get('bots');

    if (!platform || !externalId || !text) {
      return res.status(400).json({ error: 'Missing fields: platform, externalId, or text' });
    }

    const user = await userService.findOrCreateUser(platform as Platform, externalId);
    await userService.logAction(user.id, text);

    let delivered = false;

    if (platform === 'TG' && bots?.tg) {
      try {
        await bots.tg.api.sendMessage(externalId, text);
        delivered = true;
      } catch (err: any) {
        console.error(err.message);
      }
    } 
    
    else if (platform === 'VK' && bots?.vk) {
      try {
        await bots.vk.api.messages.send({
          peer_id: Number(externalId),
          message: text,
          random_id: Math.floor(Math.random() * 2147483647)
        });
        delivered = true;
      } catch (err: any) {
        console.error(err.message);
      }
    }

    else if (platform === 'DS' && bots?.ds) {
      try {
        if (!bots.ds.users) {
          throw new Error('Discord клиент недоступен');
        }
        const discordUser = await bots.ds.users.fetch(externalId);
        await discordUser.send(text);
        delivered = true;
      } catch (err: any) {
        console.error(err.message);
      }
    }

    res.json({ 
      success: true, 
      delivered, 
      platform,
      userId: user.id 
    });

  } catch (error: any) {
    console.error(error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;