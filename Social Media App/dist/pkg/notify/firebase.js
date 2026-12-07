"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("firebase-admin/app");
const messaging_1 = require("firebase-admin/messaging");
class FirebaseProvider {
    client;
    constructor(confiq) {
        this.client = (0, app_1.initializeApp)({
            credential: (0, app_1.cert)(confiq)
        });
    }
    async send(to, title, body, TextPart) {
        const message = { token: to, notification: { title, body } };
        await (0, messaging_1.getMessaging)(this.client).send(message);
    }
}
