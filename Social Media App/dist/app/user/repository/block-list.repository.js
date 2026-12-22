"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlockListRepository = void 0;
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const block_list_model_1 = require("../model/block-list.model");
class BlockListRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(block_list_model_1.BlockList);
    }
}
exports.BlockListRepository = BlockListRepository;
