"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initFirebase = exports.initnodemailer = exports.initMailJet = void 0;
const firebase_1 = require("../../pkg/notify/firebase");
const mailjet_1 = require("../../pkg/notify/mailjet");
const nodeMailer_1 = require("../../pkg/notify/nodeMailer");
const env_1 = require("../confiq/env");
const node_fs_1 = __importDefault(require("node:fs"));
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
const firebaseConfig = JSON.parse(node_fs_1.default.readFileSync("src/lib/confiq/soacila-app-48-firebase-adminsdk-fbsvc-dc9c1e12f9.json", { encoding: "utf-8" }));
exports.initFirebase = new firebase_1.FirebaseProvider(firebaseConfig);
