import { S3CloudProvider } from "../../pkg/cloud/s3.cloud";
import { env } from "../config/env";
// singleton

export const s3CloudProviderG2 = new S3CloudProvider({
    region: env.aws.s3.g2.region,
    bucketName: env.aws.s3.g2.bucketName,
    accessKey: env.aws.s3.g2.accessKey,
    secretKey: env.aws.s3.g2.secretKey,
  });



  export const s3CloudProviderG3 = new S3CloudProvider({
    region: env.aws.s3.g3.region,
    bucketName: env.aws.s3.g3.bucketName,
    accessKey: env.aws.s3.g3.accessKey,
    secretKey: env.aws.s3.g3.secretKey,
  });

   export const s3CloudProvider = new S3CloudProvider({
    region: env.aws.s3.g4.region,
    bucketName: env.aws.s3.g4.bucketName,
    accessKey: env.aws.s3.g4.accessKey,
    secretKey: env.aws.s3.g4.secretKey,
  });

    export const s3CloudProviderG5 = new S3CloudProvider({
    region: env.aws.s3.g5.region,
    bucketName: env.aws.s3.g5.bucketName,
    accessKey: env.aws.s3.g5.accessKey,
    secretKey: env.aws.s3.g5.secretKey,
  });
