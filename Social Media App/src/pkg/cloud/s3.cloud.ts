import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { ICloudProvider } from "./cloud.interface";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { toSeconds } from "../utils/time";

interface S3Config {
    region: string;
    bucketName: string;
    accessKey: string;
    secretKey: string;
}

export class S3CloudProvider implements ICloudProvider {
    private client:S3Client;
    private readonly bucketName:string;
    constructor(config:S3Config) {
        this.client = new S3Client(
            {
                region: config.region,
                credentials: {
                    accessKeyId: config.accessKey,
                    secretAccessKey: config.secretKey,
                }
            }
        )
        this.bucketName = config.bucketName;

    }

     uploadFile = async(file: Express.Multer.File,path:string): Promise<string>=>
     {
        const key = `${path}/${new Date().toISOString()}-${file.originalname}`;
        const command = new PutObjectCommand({
         Bucket: this.bucketName,
         Key: key,
         Body: file.buffer,
         ContentType: file.mimetype,
        });

        await this.client.send(command);
        return key;

     }
  deleteFile =async(fileUrl /*key */: string): Promise<void>=> {
    const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: fileUrl,
    });
    await this.client.send(command);
        
  }
  async getFile(key: string): Promise<Buffer> {
    const { Body } = await this.client.send(new GetObjectCommand({ Bucket: this.bucketName, Key: key }));
    if (!Body) throw new Error("Missing file contents");
    return Buffer.from(await Body.transformToByteArray());
  }

    generatePreSignedUrl = async(file:Express.Multer.File,path:string): Promise<string>=>
    {
        const command = new PutObjectCommand({
             Bucket : this.bucketName,
             Key : `${path}/${file.originalname}`,
             ContentType:file.mimetype

        })
       return await getSignedUrl(this.client,command,{expiresIn:toSeconds(7,"h")})
    }
}
