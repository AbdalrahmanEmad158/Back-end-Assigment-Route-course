export interface ICacheProvider {
  get(key: string): Promise<string | null>;
  
  set(key: string, value: string, ttl: number): Promise<string | null>;
  
  del(key: string): Promise<number | null>;
  
  ttl(key: string): Promise<number | null>;
}
