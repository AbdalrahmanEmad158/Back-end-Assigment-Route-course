"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const user_model_1 = require("../model/user.model");
class UserRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(user_model_1.userModel);
    }
    async findUserByEmail(email) {
        return user_model_1.userModel.findOne({ email });
        //  return this.findOneDocument({ email });   
    }
}
exports.UserRepository = UserRepository;
exports.default = new UserRepository();
