"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3CloudProvider = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const time_1 = require("../utils/time");
class S3CloudProvider {
    client;
    bucketName;
    constructor(config) {
        this.client = new client_s3_1.S3Client({
            region: config.region,
            credentials: {
                accessKeyId: config.accessKey,
                secretAccessKey: config.secretKey,
            }
        });
        this.bucketName = config.bucketName;
    }
    uploadFile = async (file, path) => {
        const command = new client_s3_1.PutObjectCommand({
            Bucket: this.bucketName,
            Key: `${path}/${new Date().toISOString()}-${file.originalname}`,
            Body: file.buffer,
            ContentType: file.mimetype,
        });
        await this.client.send(command);
        return command.input.Key;
        // `https://${this.bucketName}.s3.${this.client.config.region}.amazonaws.com/${path}/${new Date().toISOString()}-${file.originalname}`;
    };
    deleteFile = async (fileUrl /*key */) => {
        const command = new client_s3_1.DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: fileUrl,
        });
        await this.client.send(command);
    };
    generateReadUrl(key) {
        const command = new client_s3_1.GetObjectCommand({ Bucket: this.bucketName, Key: key });
        return (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn: (0, time_1.toSecounds)(5, "m") });
    }
    getFile(fileUrl /*key */) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket: this.bucketName,
            Key: fileUrl,
        });
        this.client.send(command).then((data) => {
            // Handle the data returned from S3
            console.log(data);
        }).catch((error) => {
            // Handle any errors that occurred during the request
            console.error(error);
        });
        return Promise.resolve(new Buffer(""));
    }
    generatePreSignedUrl = async (file, path) => {
        const command = new client_s3_1.PutObjectCommand({
            Bucket: this.bucketName,
            Key: `${path}/${file.originalname}`,
            ContentType: file.mimetype
        });
        return await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn: (0, time_1.toSecounds)(7, "h") });
    };
}
exports.S3CloudProvider = S3CloudProvider;
