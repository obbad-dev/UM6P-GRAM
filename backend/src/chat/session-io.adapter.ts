import { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { RequestHandler, Request } from 'express';
import { Server, ServerOptions } from 'socket.io';

export class SessionIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly sessionMiddleware: RequestHandler,
  ) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;

    server.engine.use(this.sessionMiddleware);

    server.use((socket, next) => {
      const req = socket.request as Request;
      const userId = req.session?.userId;

      if (!Number.isSafeInteger(userId) || !userId || userId <= 0) {
        return next(new Error('Unauthorized'));
      }

      socket.data.userId = userId;

      socket.use((_packet, packetNext) => {
        req.session.reload((err) => {
          if (err || req.session?.userId !== userId) {
            packetNext(new Error('Session expired or revoked'));
            socket.disconnect(true);
            return;
          }

          packetNext();
        });
      });

      next();
    });
	server.on('connection', (socket) => {
		const req = socket.request as Request;
		const userId = socket.data.userId;

		// Check session validity every 15 seconds
		const timer = setInterval(() => {
			req.session.reload((err) => {
			if (err || req.session?.userId !== userId) {
				socket.disconnect(true);
			}
			});
		}, 15000);

		// Clean up when the socket disconnects
		socket.on('disconnect', () => {
			clearInterval(timer);
		});
		});
    return server;
  }
}