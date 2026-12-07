// contract for cloud
// dependency injection
import type { Express } from 'express';
import type { Multer } from 'multer';
export interface ICloudProvider {

    // file >> file information
    // path >> path to save file '/users/123456789'
    // key >> id


  uploadFile(file: Express.Multer.File,path:string): Promise<string>;
  deleteFile(fileUrl /*key */: string): Promise<void>;
  getFile(fileUrl /*key */: string): Promise<Buffer>;
  generatePreSignedUrl(file:Partial<Express.Multer.File>,path:string): Promise<string>;
}