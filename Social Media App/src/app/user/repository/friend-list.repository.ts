import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {FriendList} from "../model/friend-list.model";
import {IFriendList} from "../interfaces/friend-list.interface";

export class FriendListRepository extends AbstractRepository<IFriendList> {
    constructor() {
        super(FriendList);
    }
}