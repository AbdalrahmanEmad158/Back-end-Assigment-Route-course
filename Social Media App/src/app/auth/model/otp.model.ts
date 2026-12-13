import { model, Schema } from "mongoose";
import { IOtp } from "../interfaces/otp.interface";
const otpSchema = new Schema<IOtp>({
   code :{
    type : String,
    required : true,
    length : 6
   },


   expiresAt : {
      type : Date ,
      required : true ,
      index : {expires :0}
   }
}
,
{
   timestamps : {
   createdAt : true,
   updatedAt : false
}
}
)
//otpSchema.index({createdAt : 1},{expireAfterSeconds:10*60})
export const Otp = model<IOtp>("Otp",otpSchema)
