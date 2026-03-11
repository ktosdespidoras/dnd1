import app from './api/index';
import { createServer as createViteServer } from 'vite';

const PORT = process.env.PORT || 3000;

const start = async () => {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(`Local server running on http://localhost:${PORT}`);
  });
};

start();
