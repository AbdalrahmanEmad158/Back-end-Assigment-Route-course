import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {IMessage} from "../interfaces/message.interface";
import {Message} from "../model/message.model";
import {injectable} from "tsyringe";

@injectable()
export class MessageRepository extends AbstractRepository<IMessage> {
  constructor() {
    super(Message);
  }
}