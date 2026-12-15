import {model, Schema} from 'mongoose';
import {IBlockList} from "../interfaces/block-list.interface";

const schema = new Schema<IBlockList>(
    {
        userId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
        blockedUserId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    },
    {
        timestamps: {
            createdAt: true,
        }
    }
);

export const BlockList = model<IBlockList>('BlockList', schema);