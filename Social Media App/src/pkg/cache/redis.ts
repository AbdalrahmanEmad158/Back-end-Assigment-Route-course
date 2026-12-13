import { logger } from "../logger/logger";
import Redis from "ioredis";
import { ICacheProvider } from "./cache.interface";
interface IRedisConfig {
    host: string;
    port: number;
    password: string;
    db?: number;
    tls?: boolean;
}
export class RedisCacheProvider implements ICacheProvider {
    private readonly client: Redis
    constructor(config:IRedisConfig)
    {
        this.client = new Redis({
            
           host: config.host,
            port: config.port,
            password: config.password,
            lazyConnect: true,
            maxLoadingRetryTime: 3,

           // db: config.db,
           // tls: config.tls ? {} : undefined
        })
        // handle Redis errors but not connection errors
        this.client.on("error", () => {
            logger.error("Redis server error");
        });

        // handle connection errors
        this.client.connect().catch(() => {
            logger.error("Redis connection error");
        }       
    )
    }
      
    async set(key :string, value:string, ttl:number) {
    try {
        return await this.client.set(key, value, "EX", ttl);
    } catch {
        logger.error("Redis SET error");
        return null;
    }
}


    async get(key:string) {
        try {
            return await this.client.get(key);
        } catch {
            logger.error("Redis GET error");
            return null;
        }
    }

    async del(key:string) {
        try {
            return await this.client.del(key);
        } catch {
            logger.error("Redis DELETE error");
            return null;
        }
}

   async ttl(key:string) {
        try {
            return await this.client.ttl(key);
        } catch {
            logger.error("Redis TTL error");
            return null;
        }
}
}
