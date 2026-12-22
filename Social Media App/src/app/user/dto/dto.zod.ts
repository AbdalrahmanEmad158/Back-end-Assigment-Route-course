import z, { string } from "zod"
import { roleEnums } from "../../../lib/enums/role.enums.js"
import { Types } from "mongoose";


export const sendNotificationDto =z.object({
  userId:z.string(),
  title:z.string(),
  body:z.string(),
  
  
})//.strict()


export const saveTokenDto =z.object({
  userId: z.string().trim().refine((val) => {
    return Types.ObjectId.isValid(val);
     //return isValidObjectId(val);
  }),
 fcmToken:z.string(),
  
  
})//.strict()


export const CreateGroupSchema =z.object({
   name: z.string(),
   users:z.array(z.string()||Types.ObjectId)
})
 



