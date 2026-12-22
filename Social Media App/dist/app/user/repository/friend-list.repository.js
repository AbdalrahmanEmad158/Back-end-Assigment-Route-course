"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendListRepository = void 0;
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const friend_list_model_1 = require("../model/friend-list.model");
class FriendListRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(friend_list_model_1.FriendList);
    }
}
exports.FriendListRepository = FriendListRepository;
