import {model, Schema} from "mongoose";
import {IMessage, OnModel} from "../interfaces/message.interface";

const schema = new Schema<IMessage>(
  {
    text: {type: String, required: true},
    from: {type: Schema.Types.ObjectId, ref: 'User', required: true,index:true},
    to: {type: Schema.Types.ObjectId, refPath: 'onModel', required: true},
    onModel: {type: String, required: true, enum: OnModel}
  },
  {timestamps: true}
);
schema.index({ to: 1, onModel: 1, createdAt: -1 });
schema.index({ from: 1, to: 1, createdAt: -1 });

export const Message = model<IMessage>('Message', schema);