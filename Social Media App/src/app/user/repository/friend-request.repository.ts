import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {IFriendRequest} from "../interfaces/friend-request.interface";
import {FriendRequest} from "../model/friend-request.model";

export class FriendRequestRepository extends AbstractRepository<IFriendRequest> {
    constructor() {
        super(FriendRequest);
    }

}