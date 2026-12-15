export interface ICacheProvider {
  get(key: string): Promise<string | null>;
  
  set(key: string, value: string, ttl: number): Promise<string>;
  
  del(key: string): Promise<number>;
  
  ttl(key: string): Promise<number>;


  sAdd(key: string, value: string): Promise<number>;

sRem(key: string, value: string): Promise<number>;

sMembers(key: string): Promise<string[]>;

sIsMember(key: string, value: string): Promise<number>;
}