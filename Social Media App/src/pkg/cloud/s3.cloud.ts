import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { ICloudProvider } from "./cloud.interface";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { toSecounds } from "../utils/time";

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
        const command = new PutObjectCommand({
         Bucket: this.bucketName,
         Key: `${path}/${new Date().toISOString()}-${file.originalname}`,
         Body: file.buffer,
         ContentType: file.mimetype,
        });

        await this.client.send(command);
        return command.input.Key as string;
       // `https://${this.bucketName}.s3.${this.client.config.region}.amazonaws.com/${path}/${new Date().toISOString()}-${file.originalname}`;

     }
  deleteFile =async(fileUrl /*key */: string): Promise<void>=> {
    const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: fileUrl,
    });
    await this.client.send(command);
        
  }
  generateReadUrl(key: string): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucketName, Key: key });
    return getSignedUrl(this.client, command, { expiresIn: toSecounds(5, "m") });
  }

  getFile(fileUrl /*key */: string): Promise<Buffer> {
    const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: fileUrl,

    });
    this.client.send(command).then((data) => {
        // Handle the data returned from S3
        console.log(data);
    }).catch((error) => {
        // Handle any errors that occurred during the request
        console.error(error);
    }
    );
    return Promise.resolve(new Buffer(""));
  }

    generatePreSignedUrl = async(file:Express.Multer.File,path:string): Promise<string>=>
    {
        const command = new PutObjectCommand({
             Bucket : this.bucketName,
             Key : `${path}/${file.originalname}`,
             ContentType:file.mimetype

        })
       return await getSignedUrl(this.client,command,{expiresIn:toSecounds(7,"h")})
    }
}
