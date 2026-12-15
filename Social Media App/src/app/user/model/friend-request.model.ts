import {model, Schema} from 'mongoose';
import {IFriendRequest} from "../interfaces/friend-request.interface";

const schema = new Schema<IFriendRequest>(
    {
        senderId: {type: Schema.Types.ObjectId, ref: "User"},
        receiverId: {type: Schema.Types.ObjectId, ref: "User"},
    },
    {
        timestamps: 
        {
            updatedAt: false, 
            //createdAt:true
        },
    }
);

export const FriendRequest = model<IFriendRequest>("FriendRequest", schema);