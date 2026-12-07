import dns from 'dns';
// Try IPv4 addresses first. On networks where IPv6 doesn't work, Node otherwise
// waits for IPv6 to time out, and calls to Google (Firebase) and Brevo fail.
dns.setDefaultResultOrder('ipv4first');

import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
dotenv.config();

import routes from './routes';
import { errorHandler } from './middleware/error.middleware';
import { initSocket } from './sockets/chat.socket';

const app = express();
const server = http.createServer(app);

// Railway/Render/etc. sit behind one proxy; needed so rate limiting sees real IPs.
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '100kb' }));

const limiter = rateLimit({ windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false });
app.use('/api/', limiter);
// Sign-up and account deletion: much stricter.
const authLimiter = rateLimit({ windowMs: 15 * 60_000, max: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' } });
app.use('/api/v1/auth/', authLimiter);
app.delete('/api/v1/users/me', authLimiter);

app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date() }));
app.use('/api/v1', routes);
app.use(errorHandler);

initSocket(server, process.env.CORS_ORIGIN || '*');

process.on('unhandledRejection', (err) => console.error('Unhandled rejection', err));

const PORT = Number(process.env.PORT || 4000);
server.listen(PORT, () => console.log(`Skill Up Chat API on :${PORT}`));