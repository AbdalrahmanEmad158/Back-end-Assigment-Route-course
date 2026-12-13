import { ICloudProvider } from "../../../pkg/cloud/cloud.interface";
import { s3CloudProvider,s3CloudProvide3, s3CloudProvide4 } from "../../../lib/cloud/init";
import  { UserRepository } from "../repository/user.repository";
import fs from "node:fs";
import { AppError } from "../../../lib/error/error";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { INotificationProvider } from "../../../pkg/notify/notify.interface";
import { userNotFound } from "../errors";

@injectable()
export class UserService{
    constructor(@inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
                @inject(TOKENS.CloudProvider) private readonly cloudProvider : ICloudProvider,
                @inject(TOKENS.FirebaseProvider) private readonly fireBaseProvider : INotificationProvider){}


   
    uploadProfilePicture = async(file: Express.Multer.File,userId:string): Promise<void> =>{
        const buffer = fs.readFileSync(file.path)
        file.buffer = buffer
        console.log("file : "+file.path)
    const key = await this.cloudProvider.uploadFile(file,`users/${userId}`)
    await this.userRepository.findOneAndUpdateDocument({_id:userId},{profilePicPath:key})
    }
     

        uploadProfilePicturePreSignedUrl = async(file: Partial<Express.Multer.File>,userId:string): Promise<string> =>{
   const url =  await this.cloudProvider.generatePreSignedUrl(file,`users/${userId}`)
   return url    
}

    deleteProfilePicture = async(userId:string): Promise<void> =>{
        const user = await this.userRepository.findOneDocument({_id:userId})
         if(!user){
            throw userNotFound
        }
        if(!user.profilePicPath){
            throw new AppError("User does not have a profile picture",404)
        }

        if(user && user.profilePicPath){
            await this.cloudProvider.deleteFile(user.profilePicPath)
            await this.userRepository.findOneAndUpdateDocument({_id:userId},{$unset: {profilePicPath:""}})
        }
        return
       

    }


    getFcmToken = async(fcmToken:string,userId:string): Promise<string> =>{
        const user = await this.userRepository.findOneDocument({_id:userId})
         if(!user){
            throw userNotFound
        }
       await this.userRepository.findOneAndUpdateDocument({_id:user._id},{$addToSet:{FCMTokens:fcmToken}})
        return "success save token"
    }

    sendNotification = async (
    userId: string,
    title: string,
    body: string
): Promise<string> => {

    const user = await this.userRepository.findOneDocument({
        _id: userId
    });

    if (!user) {
        throw new AppError("User not found", 404);
    }

    if (!user.FCMTokens?.length) {
        throw new AppError("No FCM tokens found", 400);
    }

    let sentCount = 0;

    for (const token of user.FCMTokens) {
        try {
            await this.fireBaseProvider.send(token, title, body);

            sentCount++;

        } catch (error: any) {

            if (
                error.code ===
                "messaging/registration-token-not-registered"
            ) {
                await this.userRepository.findOneAndUpdateDocument(
                    { _id: user._id },
                    { $pull: { FCMTokens: token } }
                );

            } else {
                throw error;
            }
        }
    }

    if (sentCount === 0) {
        throw new AppError("No valid FCM tokens", 400);
    }

    return "Success send notification";
}

} 