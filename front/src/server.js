import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 8080);
const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';

app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

app.get('/config.js', (_req, res) => {
  res.type('application/javascript').send(`window.__APP_CONFIG__ = { BACKEND_URL: '${backendUrl}' };`);
});

app.get('/app.js', (_req, res) => {
  res.sendFile(new URL('./app.js', import.meta.url).pathname);
});

app.use(express.static('public'));

app.listen(port, () => {
  console.log(`Quizzy frontend listening on ${port}`);
});
