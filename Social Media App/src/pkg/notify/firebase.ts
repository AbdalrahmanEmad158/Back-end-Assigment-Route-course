import type { INotificationProvider } from "./notify.interface";
import { type App, type ServiceAccount, initializeApp, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

export class FirebaseProvider implements INotificationProvider {
  private readonly client: App;

  constructor(config: ServiceAccount) {
    this.client = initializeApp({ credential: cert(config) });
  }

  async send(to: string, title: string, body: string): Promise<void> {
    await getMessaging(this.client).send({ token: to, notification: { title, body } });
  }
}
