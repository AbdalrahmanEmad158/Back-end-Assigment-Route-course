import {model, Schema} from 'mongoose';
import {IFriendList} from "../interfaces/friend-list.interface";

const schema = new Schema<IFriendList>(
    {
        userId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
        friendId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    },
    {
        timestamps: {
            createdAt: true,
        }
    }
);

export const FriendList = model<IFriendList>('FriendList', schema);