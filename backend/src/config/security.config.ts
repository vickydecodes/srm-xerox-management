import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { xss } from 'express-xss-sanitizer';
import mongoSanitize from 'express-mongo-sanitize';
import compression from 'compression';
import cookieParser from 'cookie-parser';

export const applySecurityMiddlewares = (app: Express) => {
  console.log('🛡️ Applying security middlewares...');

  app.use(cookieParser());
  console.log('✅ Cookie parser active');

  const origins = process.env.ALLOWED_ORIGINS?.split(',') ?? [];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || origins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      exposedHeaders: ['Content-Disposition'],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    })
  );
  console.log(`✅ CORS enabled for origins: ${origins.join(', ')}`);

  app.use(helmet());
  console.log('✅ Helmet enabled');

  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true }));
  console.log('✅ Body parser configured');

  const xssOptions = {
    maxDepth: 50,
    allowedKeys: ['name', 'title'],
    allowedTags: ['b', 'i', 'em', 'strong', 'h1', 'h2'],
  };

  app.use(xss(xssOptions));
  console.log('✅ XSS sanitizer enabled');

  app.use(compression());
  console.log('✅ Response compression enabled');

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many login attempts, please try again after 15 minutes' },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
  });

  app.use('/api/v1/auths/login', loginLimiter);
  app.use('/api', apiLimiter);
  console.log('✅ Rate limiters enabled (login: 15 failed/15m, api: 1500/15m)');

  console.log('🟢 Security middleware setup complete\n');
};
