import { Request, Response } from 'express';
import { UserService } from '../../services/user.service';

const userService = new UserService();

export const checkBan = async (req: Request, res: Response) => {
  try {
    const { id } = req.params as { id: string }; 
    const userId = parseInt(id);
    if (isNaN(userId)) {
      return res.status(400).json({ error: 'ID должен быть числом' });
    }

    const isBanned = await userService.isUserBanned(userId);
    res.json({ userId, isBanned });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при проверке бана' });
  }
};