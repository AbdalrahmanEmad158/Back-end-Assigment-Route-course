import Mailjet from 'node-mailjet'
import { INotificationProvider } from "./notify.interface";

interface IMailJetConfig {
    apiKey: string;
    apiSecret: string;
    fromEmail: string;
    fromName: string;
}

export class MailJetProvider implements INotificationProvider{
   private client : Mailjet
   private readonly fromEmail: string
   private readonly fromName : string
    constructor(config: IMailJetConfig){
        this.client = new Mailjet({
            apiKey: config.apiKey,
            apiSecret: config.apiSecret,
        })
        this.fromEmail = config.fromEmail
        this.fromName = config.fromName
    }

   async send(to :string,subject:string,html:string,TextPart:string){
 await this.client.post('send', { version: 'v3.1' }).request({
  Messages: [
    {
      From: {
        Email: this.fromEmail,
        Name: this.fromName,
      },
      To: [
        {
          Email: to,
         
        },
      ],
      Subject: subject,
      TextPart: TextPart,
      HTMLPart: html,
    },
  ],
})

    }

}