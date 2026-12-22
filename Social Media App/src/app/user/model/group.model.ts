import {model, Schema} from "mongoose";
import {IGroup} from "../interfaces/group.interface";

const schema = new Schema<IGroup>(
  {
    roomId: {type: String, required: true},
    name: {type: String, required: true},
    users: [{type: Schema.Types.ObjectId, ref: 'User'}],
    admins: [{type: Schema.Types.ObjectId, ref: 'User'}],
  },
  {
    timestamps: true
  }
);

export const Group = model<IGroup>("Group",schema );