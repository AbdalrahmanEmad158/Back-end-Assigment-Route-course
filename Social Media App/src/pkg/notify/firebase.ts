import { INotificationProvider } from "./notify.interface";
import  {App , initializeApp,cert}  from "firebase-admin"
import  {getMessaging, Message}  from "firebase-admin/messaging"

export class FirebaseProvider implements INotificationProvider
{
    private readonly client:App
    constructor(confiq:any)
    {
        this.client = initializeApp({
  credential: cert(confiq)
});
    }// to >> FCM token
// title >> 'welcome'
// body >> 'welcome to our app'
      async send(to: string, title: string, body: string, TextPart?: string): Promise<void>
       {
        console.log("____________________123____")
        console.log(to,title,body)
        const message :Message = {token:to,notification:{title,body}}
         await getMessaging(this.client).send({token:to,notification:{title,body}
        })
       }
} 