import z from "zod"
import { roleEnums } from "../../../lib/enums/role.enums.js"
import { genderEnums } from "../enums/enums.js"

export const signupDto =z.object({
    email : z.email().toLowerCase().trim().min(1),
    firstName:z.string().min(3).max(30).trim(),
    lastName:z.string().min(3).max(30).trim(),
    password:z.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/)
    .trim(),
    // regex phone :   /^(?=.*[A-Z])(?=.*[a-z])(?=.*[\W])(?=.*\d).{6,16}$/
    phone :z.string().regex(/^(\+20)?01[0125][0-9]{8}$/gm).optional(),
    //regex(/^(\+20)?01[0-25][0-9]{8}$/gm)
   // provider : z.enum(["local", "google", "facebook"]).default("local"),
    gender : z.enum(genderEnums).default(0).optional(),
    dop :z.coerce.date().optional(),
  
})//.strict()


export const verifyAccountDto =z.object({
   email : z.email().toLowerCase().trim().min(1),
     code:z.string().length(6),
})


export const enableTwoStepVerfication =z.object({
   email : z.email().toLowerCase().trim().min(1),
     code:z.string().length(6),
})

export const verifyCodeToLogin =z.object({
   email : z.email().toLowerCase().trim().min(1),
     code:z.string().length(6),
})

export const loginDto =z.object({
    email : z.email().toLowerCase().trim().min(1),
    password:z.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim(),
       fcmToken : z.string(),
    })


export const sendOtpDto =z.object({
    email : z.email().toLowerCase().trim().min(1),
})


export const resetPasswprdDto =z.object({
    email : z.email().toLowerCase().trim().min(1),
     code:z.string().length(6),
     newPassword :z.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim()
})

export const changePasswprdDto =z.object({
    currentPassword :z.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim(),
    newPassword :z.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim(),
    reNewPassword:z.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim()
    }).refine((values)=> values.newPassword===values.reNewPassword,
      {
        message :'Passwords do not match',
        path : ["reNewPassword"]
      })

export const loginWithGoogleDto = z.object({
    idToken: z.string().min(1).trim(),
  });