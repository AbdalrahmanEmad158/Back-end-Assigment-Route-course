import nodemailer, { Transport ,Transporter,createTransport} from "nodemailer"
import {env} from "../../lib/config/env"
import { INotificationProvider } from "./notify.interface";
import { logger } from "../logger/logger";
interface INodeMailerConfig {
    host?: string;
    port?: number;
    service?: string;
    secure?: boolean;
    user?: string;
    pass?: string;
    fromEmail: string;
  
}



export class NodeMailerProvider implements INotificationProvider{
   private client : Transporter
   private readonly fromEmail: string

    constructor(config: INodeMailerConfig){
        this.client = createTransport({
            host: config.host||"smtp.gmail.com",
            port: config.port||587,
         service : config.service||"gmail",
         secure : config.secure||false,
                  auth:{
                   user:config.user//||process.env.MAIL_USER||env.EMAIL_USER,
                  , pass : config.pass//||process.env.MAIL_PASS||env.EMAIL_PASS,
                  },
        })
        this.fromEmail = config.fromEmail
   
    }


   nodeMailerConnection = async()=>{
        try {
  await  this.client.verify();
  logger.info("Server is ready to take our messages");
} catch (err) {
 logger.error("Verification failed:", {
      error: err instanceof Error ? err.message : String(err),
    });

            throw new Error("Mail connection failed", {
                cause: err,
            });
    }
}

   async send(emailTo :string,subject:string,html:string,TextPart:string)
   {
     this.client.sendMail({
        from: this.fromEmail,
        to: emailTo,
        subject: subject,
        text: TextPart,
        html: html,
     })
     
   }
}
