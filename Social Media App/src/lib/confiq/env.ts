import "dotenv/config";
import { z } from 'zod';

const schema = z.object({
  PORT: z.string().default('3000'),
  MONGODB_URL: z.string(),
  ATLAS_USER:z.string(),
  ATLAS_PASSWORD:z.string(),
  ATLAS_DB_URL:z.string(),

  JWT_USER_ACCESS_SECRET: z.string(),
  JWT_ADMIN_ACCESS_SECRET: z.string(),
  JWT_USER_REFRESH_SECRET: z.string(),
  JWT_ADMIN_REFRESH_SECRET: z.string(),

  ACESS_TOKEN_EXPIRES: z.string().default('1h'),
  REFRESH_TOKEN_EXPIRES: z.string().default('7d'),

  MAIL_USER: z.string().trim().toLowerCase(),
  MAIL_PASSWORD: z.string(),


  GOOGLE_WEB_OAUTH_CLIENT_ID: z.string(),
  GOOGLE_WEB_OAUTH_CLIENT_SECRET: z.string().optional(),

  REDIS_PORT: z.string().default('6379'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PASSWORD: z.string().default(''),
  REDIS_CLOUDE_UPSTACH_URL: z.string().optional(),

  MAILJET_API_KEY: z.string(),
  MAILJET_SECRET_KEY: z.string(),
  MAILJET_FROM_EMAIL: z.string(),
  MAILJET_FROM_NAME: z.string(),

ENCRYPTION_KEY_LENGTH:z.string().default('32'),
  ENCRYPTION_KEY:z.string(),
  IV_LENGTH:z.string().default('16'),
  SALT_ROUND:z.string().default('10'),

  
});

const parsed = schema.parse(process.env);

export const env = {
  port: Number(parsed.PORT)||5000,

  db: {
    url: parsed.MONGODB_URL,
    atlas: {
      user: parsed.ATLAS_USER || '',
      password: parsed.ATLAS_PASSWORD || '',
      url: parsed.ATLAS_DB_URL || '',
    },
  },

  jwt: {
  
    userAccessSecret: parsed.JWT_USER_ACCESS_SECRET,
    adminAccessSecret: parsed.JWT_ADMIN_ACCESS_SECRET,
    userRefreshSecret: parsed.JWT_USER_REFRESH_SECRET,
    adminRefreshSecret: parsed.JWT_ADMIN_REFRESH_SECRET,


    accessTokenExpires: parsed.ACESS_TOKEN_EXPIRES,
    refreshTokenExpires: parsed.REFRESH_TOKEN_EXPIRES,
  },

  nodeMailer: {
    user: parsed.MAIL_USER,
    password: parsed.MAIL_PASSWORD,
  },

  google: {
    webClientId: parsed.GOOGLE_WEB_OAUTH_CLIENT_ID,
    webClientSecret: parsed.GOOGLE_WEB_OAUTH_CLIENT_SECRET || '',
    iosClientId: parsed.GOOGLE_WEB_OAUTH_CLIENT_ID,
  },

  redis: {
    host: parsed.REDIS_HOST,
    port: Number(parsed.REDIS_PORT)||6379,
    password: parsed.REDIS_PASSWORD,
    cloudUpstashUrl: parsed.REDIS_CLOUDE_UPSTACH_URL || '',
  },

  mailjet: {
    apiKey:   parsed.MAILJET_API_KEY || '',
    apiSecret:  parsed.MAILJET_SECRET_KEY || '',
    fromEmail:  parsed.MAILJET_FROM_EMAIL || '',
    fromName:  parsed.MAILJET_FROM_NAME || '',
  },

 

  security: {
       encryption:{
        encryptionKeyLength: Number(parsed.ENCRYPTION_KEY_LENGTH)||32,
        encryptionKey: parsed.ENCRYPTION_KEY || '',
        ivLength: Number(parsed.IV_LENGTH)||16,
    },
    hashing: {
      saltRound: Number(parsed.SALT_ROUND)|| 10,
    }
  },
 
};