import { INotificationProvider } from "./notify.interface";
import  {App , initializeApp,cert}  from "firebase-admin/app"
import  {getMessaging, Message}  from "firebase-admin/messaging"

class FirebaseProvider implements INotificationProvider
{
    private readonly client:App
    constructor(confiq:any)
    {
        this.client = initializeApp({
  credential: cert(confiq)
});
    }
      async send(to: string, title: string, body: string, TextPart?: string): Promise<void>
       {
        const message :Message = {token:to,notification:{title,body}}
         await getMessaging(this.client).send(message)
       }
} 