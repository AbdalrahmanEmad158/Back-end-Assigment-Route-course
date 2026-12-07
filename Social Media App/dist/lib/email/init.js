"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initnodemailer = exports.initMailJet = void 0;
const mailjet_1 = require("../../pkg/notify/mailjet");
const nodeMailer_1 = require("../../pkg/notify/nodeMailer");
const env_1 = require("../confiq/env");
exports.initMailJet = new mailjet_1.MailJetProvider({
    apiKey: env_1.env.mailjet.apiKey,
    apiSecret: env_1.env.mailjet.apiSecret,
    fromEmail: env_1.env.mailjet.fromEmail,
    fromName: env_1.env.mailjet.fromName,
});
exports.initnodemailer = new nodeMailer_1.nodeMailerProvider({
    fromEmail: `"Ngl Team" <${process.env.MAIL_USER || env_1.env.nodeMailer.user}>`,
    user: process.env.MAIL_USER || env_1.env.nodeMailer.user,
    pass: process.env.MAIL_PASS || env_1.env.nodeMailer.password,
});
