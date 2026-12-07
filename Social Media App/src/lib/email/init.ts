import { MailJetProvider } from "../../pkg/notify/mailjet";
import { nodeMailerProvider } from "../../pkg/notify/nodeMailer";
import { env} from "../confiq/env";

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