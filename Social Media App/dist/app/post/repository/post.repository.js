"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const user_model_1 = require("../model/user.model");
class postRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(user_model_1.postModel);
    }
}
exports.default = new postRepository();
