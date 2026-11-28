import { Injectable } from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class SessionService {
  async start(req: Request, userId: number): Promise<void> {
    if (!req.session) {
      throw new Error('Session is not configured on this request');
    }
    await new Promise<void>((resolve, reject) => {
      req.session.regenerate((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    req.session.userId = userId;

    await new Promise<void>((resolve, reject) => {
      req.session.save((saveErr) => {
        if (saveErr) req.session.destroy(() => reject(saveErr));
        else resolve();
      });
    });
  }

  async end(req: Request): Promise<void> {
    const session = req.session;
    if (!session) {
      return;
    }

    await new Promise<void>((resolve, reject) => {
      session.destroy((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
}

