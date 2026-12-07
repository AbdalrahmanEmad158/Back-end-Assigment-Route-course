import { ICloudProvider } from "../../../pkg/cloud/cloud.interface";
import { s3CloudProvider,s3CloudProvide3, s3CloudProvide4 } from "../../../lib/cloud/init";
import userRepository, { UserRepository } from "../repository/user.repository";
import fs from "node:fs";
import { AppError } from "../../../lib/error/error";
export class UserService{
    private readonly userRepository: UserRepository = userRepository;
    private readonly cloudProvider : ICloudProvider = s3CloudProvide4


   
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

} 

export default new UserService()