import {Types} from "mongoose";

export interface IGroup {
  name: string;
  roomId: string;
  users: (string | Types.ObjectId)[];
  admins: (string | Types.ObjectId)[];
  createdAt?: Date;
  updatedAt?: Date;
}