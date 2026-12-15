"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FirebaseProvider = void 0;
const firebase_admin_1 = require("firebase-admin");
const messaging_1 = require("firebase-admin/messaging");
class FirebaseProvider {
    client;
    constructor(confiq) {
        this.client = (0, firebase_admin_1.initializeApp)({
            credential: (0, firebase_admin_1.cert)(confiq)
        });
    } // to >> FCM token
    // title >> 'welcome'
    // body >> 'welcome to our app'
    async send(to, title, body, TextPart) {
        console.log("____________________123____");
        console.log(to, title, body);
        const message = { token: to, notification: { title, body } };
        await (0, messaging_1.getMessaging)(this.client).send({ token: to, notification: { title, body }
        });
    }
}
exports.FirebaseProvider = FirebaseProvider;
