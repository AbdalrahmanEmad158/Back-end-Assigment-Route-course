import { NextFunction,Request,Response } from "express";
import {AuthService} from "../service/auth.service";
import validateBody from "../../../lib/validation/validation";
import * as authDto from "../dto/dto.zod";
import { setCookies } from "../utils/token";
import { userDocument } from "../../user/model/user.model";
import { TUserPayload } from "../../../lib/interface/userPayload.interface";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";

@injectable()
export class AuthController {
    
    constructor(@inject(TOKENS.AuthService) private authService:AuthService) {
       // this.register = this.register.bind(this)
        
    }
     register= async(req:Request, res:Response,next:NextFunction) =>{
       try{
         const data = validateBody(authDto.signupDto,req.body)
        const user = await this.authService.register(data)
        res.status(201).json({message:"user created successfully",user})
       }
       catch(err){
        next(err)
       }
        
    }


      verifyAccounr = async (req:Request, res:Response,next:NextFunction)=>{
   try {
     
       const data = validateBody(authDto.verifyAccountDto,req.body)
        const {email,code} = data
     const verifiedData = await this.authService.verifyAccount(email,code)
     return res.status(200).json({
        success : true ,
        message : "user verified successful",
        user : verifiedData
     })
   } catch (error) {
    next(error)
   }
}

 enableToStepVefication = async(req:Request, res:Response,next:NextFunction)=>{
   try {
     
       const data = validateBody(authDto.enableTwoStepVerfication,req.body)
        const {email,code} = data
     const enableTwoStepVerfication = await this.authService.enableTwoStepVerication(email,code)
     return res.status(200).json({
        success : true ,
        message : "user enable Two Step Verfication successful",
        user : enableTwoStepVerfication
     })
   } catch (error) {
    next(error)
   }
}

 sendOtpVerify = async(req:Request, res:Response, next:NextFunction)=> {
  try {
   const data = validateBody(authDto.sendOtpDto,req.body)
    const {email} = data;
    await this.authService.sendOtpVerify(email);
    res.status(200).json({message: "new otp sent,check user email", success: true});
  } catch (err) {
    next(err);
  }
}

 logIn = async(req:Request, res:Response,next:NextFunction)=>{
   try {
      const data = validateBody(authDto.loginDto,req.body)
        const {email,password,fcmToken} = data
     const  tokens = await this.authService.logIn(email ,password,fcmToken)
     if (!tokens) {
      return res.json({ message: "check your inbox, we sent OTP", success: true });
     }
     console.log(tokens)
    setCookies(res,tokens.tokens.accessToken,tokens.tokens.refreshToken)

     return res.status(200).json({
        success : true ,
        message : "user login successful",
        accessToken : tokens.tokens.accessToken,
        refreshToken : tokens.tokens.refreshToken,
        user:tokens.user
     })
   }
    catch (error) {
    next(error)
   }
}

verifyCodeToLogin = async(req:Request, res:Response, next:NextFunction) => {
  try {
    const data = validateBody(authDto.verifyCodeToLogin,req.body)
    const { email, code } = data
    const { accessToken, refreshToken } = await this.authService.verifyCode2StepVerification(email, code);

    setCookies(res,accessToken,refreshToken)

    res.json({ message: "login successfully", success: true ,
     accessToken : accessToken,refreshToken : refreshToken
    });
  } catch (error) {
    next(error);
  }
}
 
 sendOtp = async(req:Request, res:Response, next:NextFunction) =>{
  try {
   const data = validateBody(authDto.sendOtpDto,req.body)
    const {email} = data;
    await this.authService.sendOtp(email);
    res.status(200).json({message: "new otp sent,check user email", success: true});
  } catch (err) {
    next(err);
  }
}



 resetPassword = async(req:Request, res:Response, next:NextFunction)=>{
    try {
      const data = validateBody(authDto.resetPasswprdDto,req.body)
    const {email,code,newPassword} = data;
    await this.authService.resetPassword(email,code,newPassword,req.user as userDocument);
    res.status(200).json({message: "you are reset password successful", success: true});
  } catch (err) {
    next(err);
  }
}
changePassword = async(req:Request, res:Response, next:NextFunction)=>{
   try {
      const data = validateBody(authDto.changePasswprdDto,req.body)
    const {currentPassword ,newPassword,reNewPassword} = data;
    await this.authService.changePassword(currentPassword ,newPassword,reNewPassword,req.user as userDocument);
    res.status(200).json({message: "you are chanhe password successful", success: true});
  } catch (err) {
    next(err);
  }
}
loginWithGoogle = async(req:Request, res:Response, next:NextFunction)=>{
    try {
      const data = validateBody(authDto.loginWithGoogleDto,req.body)
      const {idToken} = data;
      const {accessToken,refreshToken} = await this.authService.loginWithGoogle(idToken);
   
      setCookies(res,accessToken,refreshToken)


      res.status(200).json({message: "you are login with google successful", success: true,accessToken : accessToken, refreshToken : refreshToken});
    } catch (err) {
      next(err);
    }
   }


    refreshToken = async(req:Request, res:Response, next:NextFunction)=>{
    try {
      const refreshtoken = req.cookies?.refresh_token || req.headers?.reftoken
     
      const {accessToken,refreshToken} = await this.authService.refreshToken(refreshtoken)

      setCookies(res,accessToken,refreshToken)

      return res.status(200).json({
        success : true ,
        message : "user refresh token successful",
        accessToken : accessToken,
        refreshToken : refreshToken,
       
     })
      
    } catch (error) {
      next(error)
    }
   }

  logout = async (req:Request, res:Response, next:NextFunction)=>{
      try {
    
        const logout= await this.authService.logout(req.accessTokenDecodedData as TUserPayload,req.refreshTokenDecodedData as TUserPayload)
        res.clearCookie("access_token")
 
        res.clearCookie("refresh_token")
        res.status(200).json({
            success : true ,
        message : "user logout success",
        data : logout
        })
      } catch (error) {
        next(error)
      }
    }



     logoutFromAllDevice = async (req:Request, res:Response, next:NextFunction)=>{
      try {
    
        const logout= await this.authService.logoutFromAllDevice(req.accessTokenDecodedData as TUserPayload,req.user as userDocument)
        res.clearCookie("access_token")
 
        res.clearCookie("refresh_token")
        res.status(200).json({
            success : true ,
        message : "user logout from all device success",
        data : logout
        })
      } catch (error) {
        next(error)
      }
    }

}
