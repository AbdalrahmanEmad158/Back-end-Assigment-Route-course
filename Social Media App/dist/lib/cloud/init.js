"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.s3CloudProvide5 = exports.s3CloudProvide4 = exports.s3CloudProvide3 = exports.s3CloudProvider = void 0;
const s3_cloud_1 = require("../../pkg/cloud/s3.cloud");
const env_1 = require("../confiq/env");
// singleton
exports.s3CloudProvider = new s3_cloud_1.S3CloudProvider({
    region: env_1.env.aws.s3.g2.region,
    bucketName: env_1.env.aws.s3.g2.bucketName,
    accessKey: env_1.env.aws.s3.g2.accessKey,
    secretKey: env_1.env.aws.s3.g2.secretKey,
});
exports.s3CloudProvide3 = new s3_cloud_1.S3CloudProvider({
    region: env_1.env.aws.s3.g3.region,
    bucketName: env_1.env.aws.s3.g3.bucketName,
    accessKey: env_1.env.aws.s3.g3.accessKey,
    secretKey: env_1.env.aws.s3.g3.secretKey,
});
exports.s3CloudProvide4 = new s3_cloud_1.S3CloudProvider({
    region: env_1.env.aws.s3.g4.region,
    bucketName: env_1.env.aws.s3.g4.bucketName,
    accessKey: env_1.env.aws.s3.g4.accessKey,
    secretKey: env_1.env.aws.s3.g4.secretKey,
});
exports.s3CloudProvide5 = new s3_cloud_1.S3CloudProvider({
    region: env_1.env.aws.s3.g5.region,
    bucketName: env_1.env.aws.s3.g5.bucketName,
    accessKey: env_1.env.aws.s3.g5.accessKey,
    secretKey: env_1.env.aws.s3.g5.secretKey,
});
