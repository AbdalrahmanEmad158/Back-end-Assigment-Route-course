import { MailJetProvider } from "../../pkg/email/mailjet";
import { nodeMailerProvider } from "../../pkg/email/nodeMailer";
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