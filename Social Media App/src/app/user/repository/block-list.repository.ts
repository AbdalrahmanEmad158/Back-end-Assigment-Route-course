import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {IBlockList} from "../interfaces/block-list.interface";
import {BlockList} from "../model/block-list.model";

export class BlockListRepository extends AbstractRepository<IBlockList> {
    constructor() {
        super(BlockList);
    }
}