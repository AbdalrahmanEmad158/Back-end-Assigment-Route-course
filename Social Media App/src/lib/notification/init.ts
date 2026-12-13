import { FirebaseProvider } from "../../pkg/notify/firebase";
import { MailJetProvider } from "../../pkg/notify/mailjet";
import { NodeMailerProvider } from "../../pkg/notify/nodeMailer";
import { env} from "../config/env";
import fs from "node:fs"



export const initMailJet =new MailJetProvider({
    apiKey: env.mailjet.apiKey,
    apiSecret: env.mailjet.apiSecret,
    fromEmail: env.mailjet.fromEmail,
        fromName: env.mailjet.fromName,
    })

    export const nodeMailer = new NodeMailerProvider({
        fromEmail:  `"Ngl Team" <${process.env.MAIL_USER||env.nodeMailer.user}>`,
        user: process.env.MAIL_USER||env.nodeMailer.user,
        pass: process.env.MAIL_PASS||env.nodeMailer.password,
    })

const firebaseConfig = JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS || "src/lib/confiq/soacila-app-48-firebase-adminsdk-fbsvc-dc9c1e12f9.json",{encoding:"utf-8"}))
     export const initFirebase = new FirebaseProvider(firebaseConfig)
