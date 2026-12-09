import { FirebaseProvider } from "../../pkg/notify/firebase";
import { MailJetProvider } from "../../pkg/notify/mailjet";
import { nodeMailerProvider } from "../../pkg/notify/nodeMailer";
import { env} from "../confiq/env";
import fs from "node:fs"
import path from "node:path";


export const initMailJet =new MailJetProvider({
    apiKey: env.mailjet.apiKey,
    apiSecret: env.mailjet.apiSecret,
    fromEmail: env.mailjet.fromEmail,
        fromName: env.mailjet.fromName,
    })

    export const initnodemailer = new nodeMailerProvider({
        fromEmail:  `"Ngl Team" <${process.env.MAIL_USER||env.nodeMailer.user}>`,
        user: process.env.MAIL_USER||env.nodeMailer.user,
        pass: process.env.MAIL_PASS||env.nodeMailer.password,
    })

const firebaseConfig = JSON.parse(fs.readFileSync("src/lib/confiq/soacila-app-48-firebase-adminsdk-fbsvc-dc9c1e12f9.json",{encoding:"utf-8"}))
     export const initFirebase = new FirebaseProvider(firebaseConfig)