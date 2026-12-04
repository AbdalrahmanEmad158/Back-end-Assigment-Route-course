"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nodeMailerProvider = void 0;
const nodemailer_1 = require("nodemailer");
const logger_1 = require("../logger/logger");
class nodeMailerProvider {
    client;
    fromEmail;
    constructor(config) {
        this.client = (0, nodemailer_1.createTransport)({
            host: config.host || "smtp.gmail.com",
            port: config.port || 587,
            service: config.service || "gmail",
            secure: config.secure || false,
            auth: {
                user: config.user //||process.env.MAIL_USER||env.EMAIL_USER,
                ,
                pass: config.pass //||process.env.MAIL_PASS||env.EMAIL_PASS,
            },
        });
        this.fromEmail = config.fromEmail;
    }
    nodeMailerConnection = async () => {
        try {
            await this.client.verify();
            logger_1.logger.info("Server is ready to take our messages");
        }
        catch (err) {
            logger_1.logger.error("Verification failed:", {
                error: err instanceof Error ? err.message : String(err),
            });
            throw new Error("Mail connection failed", {
                cause: err,
            });
        }
    };
    async sendEmail(emailTo, subject, html, TextPart) {
        this.client.sendMail({
            from: this.fromEmail,
            to: emailTo,
            subject: subject,
            text: TextPart,
            html: html,
        });
    }
}
exports.nodeMailerProvider = nodeMailerProvider;
