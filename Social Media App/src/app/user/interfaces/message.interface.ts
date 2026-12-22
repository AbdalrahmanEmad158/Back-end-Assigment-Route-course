import {Types} from "mongoose";

export enum OnModel {
  User = 'User',
  Group = 'Group'
}

export interface IMessage {
  text: string;
  from: string | Types.ObjectId;
  to: string | Types.ObjectId; // userId or groupId
  onModel: OnModel
  createdAt?: Date;
  updatedAt?: Date;
}