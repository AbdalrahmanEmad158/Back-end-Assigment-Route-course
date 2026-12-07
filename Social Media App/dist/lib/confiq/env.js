"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
require("dotenv/config");
const zod_1 = require("zod");
const schema = zod_1.z.object({
    PORT: zod_1.z.string().default('3000'),
    MONGODB_URL: zod_1.z.string(),
    ATLAS_USER: zod_1.z.string(),
    ATLAS_PASSWORD: zod_1.z.string(),
    ATLAS_DB_URL: zod_1.z.string(),
    JWT_USER_ACCESS_SECRET: zod_1.z.string(),
    JWT_ADMIN_ACCESS_SECRET: zod_1.z.string(),
    JWT_USER_REFRESH_SECRET: zod_1.z.string(),
    JWT_ADMIN_REFRESH_SECRET: zod_1.z.string(),
    ACESS_TOKEN_EXPIRES: zod_1.z.string().default('1h'),
    REFRESH_TOKEN_EXPIRES: zod_1.z.string().default('7d'),
    MAIL_USER: zod_1.z.string().trim().toLowerCase(),
    MAIL_PASSWORD: zod_1.z.string(),
    GOOGLE_WEB_OAUTH_CLIENT_ID: zod_1.z.string(),
    GOOGLE_WEB_OAUTH_CLIENT_SECRET: zod_1.z.string().optional(),
    REDIS_PORT: zod_1.z.string().default('6379'),
    REDIS_HOST: zod_1.z.string().default('localhost'),
    REDIS_PASSWORD: zod_1.z.string().default(''),
    REDIS_CLOUDE_UPSTACH_URL: zod_1.z.string().optional(),
    MAILJET_API_KEY: zod_1.z.string(),
    MAILJET_SECRET_KEY: zod_1.z.string(),
    MAILJET_FROM_EMAIL: zod_1.z.string(),
    MAILJET_FROM_NAME: zod_1.z.string(),
    ENCRYPTION_KEY_LENGTH: zod_1.z.string().default('32'),
    ENCRYPTION_KEY: zod_1.z.string(),
    IV_LENGTH: zod_1.z.string().default('16'),
    SALT_ROUND: zod_1.z.string().default('10'),
    S3_REGION: zod_1.z.string(),
    S3_BUCKET_NAME: zod_1.z.string(),
    S3_ACCESS_KEY: zod_1.z.string(),
    S3_SECRET_KEY: zod_1.z.string(),
    S3_REGION3: zod_1.z.string(),
    S3_BUCKET_NAME3: zod_1.z.string(),
    S3_ACCESS_KEY3: zod_1.z.string(),
    S3_SECRET_KEY3: zod_1.z.string(),
    S3_REGION4: zod_1.z.string(),
    S3_BUCKET_NAME4: zod_1.z.string(),
    S3_ACCESS_KEY4: zod_1.z.string(),
    S3_SECRET_KEY4: zod_1.z.string(),
    S3_REGION5: zod_1.z.string(),
    S3_BUCKET_NAME5: zod_1.z.string(),
    S3_ACCESS_KEY5: zod_1.z.string(),
    S3_SECRET_KEY5: zod_1.z.string(),
});
const parsed = schema.parse(process.env);
exports.env = {
    port: Number(parsed.PORT) || 5000,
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
        port: Number(parsed.REDIS_PORT) || 6379,
        password: parsed.REDIS_PASSWORD,
        cloudUpstashUrl: parsed.REDIS_CLOUDE_UPSTACH_URL || '',
    },
    mailjet: {
        apiKey: parsed.MAILJET_API_KEY || '',
        apiSecret: parsed.MAILJET_SECRET_KEY || '',
        fromEmail: parsed.MAILJET_FROM_EMAIL || '',
        fromName: parsed.MAILJET_FROM_NAME || '',
    },
    security: {
        encryption: {
            encryptionKeyLength: Number(parsed.ENCRYPTION_KEY_LENGTH) || 32,
            encryptionKey: parsed.ENCRYPTION_KEY || '',
            ivLength: Number(parsed.IV_LENGTH) || 16,
        },
        hashing: {
            saltRound: Number(parsed.SALT_ROUND) || 10,
        }
    },
    aws: {
        s3: {
            g2: {
                region: parsed.S3_REGION,
                bucketName: parsed.S3_BUCKET_NAME,
                accessKey: parsed.S3_ACCESS_KEY,
                secretKey: parsed.S3_SECRET_KEY,
            },
            g3: {
                region: parsed.S3_REGION3,
                bucketName: parsed.S3_BUCKET_NAME3,
                accessKey: parsed.S3_ACCESS_KEY3,
                secretKey: parsed.S3_SECRET_KEY3,
            },
            g4: {
                region: parsed.S3_REGION4,
                bucketName: parsed.S3_BUCKET_NAME4,
                accessKey: parsed.S3_ACCESS_KEY4,
                secretKey: parsed.S3_SECRET_KEY4,
            },
            g5: {
                region: parsed.S3_REGION5,
                bucketName: parsed.S3_BUCKET_NAME5,
                accessKey: parsed.S3_ACCESS_KEY5,
                secretKey: parsed.S3_SECRET_KEY5,
            }
        }
    }
};
