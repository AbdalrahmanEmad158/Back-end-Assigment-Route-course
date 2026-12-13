import { ICloudProvider } from "../../../pkg/cloud/cloud.interface";
import  { UserRepository } from "../repository/user.repository";
import fs from "node:fs";
import { AppError } from "../../../lib/error/error";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { INotificationProvider } from "../../../pkg/notify/notify.interface";

@injectable()
export class UserService{
    constructor(@inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
                @inject(TOKENS.CloudProvider) private readonly cloudProvider : ICloudProvider,
                @inject(TOKENS.FirebaseProvider) private readonly firebaseProvider : INotificationProvider){}


   
    uploadProfilePicture = async(file: Express.Multer.File,userId:string): Promise<void> =>{
        const buffer = fs.readFileSync(file.path)
        file.buffer = buffer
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
            throw new Error("User not found")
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


    saveFcmToken = async(fcmToken:string,userId:string): Promise<string> =>{
        const user = await this.userRepository.findOneDocument({_id:userId})
         if(!user){
            throw new Error("User not found")
        }
      await this.userRepository.findOneAndUpdateDocument({_id:user._id},{$addToSet:{FCMTokens:fcmToken}})
        return "success save token"
    }

     sendNotification = async(userId:string,title:string,body:string): Promise<string> =>{
        const user = await this.userRepository.findOneDocument({_id:userId})
         if(!user){
            throw new Error("User not found")
        }
        if (!user.FCMTokens?.[0]) {
            throw new AppError("there is no fcm token assign to this user",400)
        }
       await this.firebaseProvider.send(user?.FCMTokens[0],title,body)
        return "Notification sent successfully"
       

    }

}
