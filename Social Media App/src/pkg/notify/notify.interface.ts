export interface INotificationProvider {
    send(to: string, title: string, body: string, TextPart?: string): Promise<void>;
  }