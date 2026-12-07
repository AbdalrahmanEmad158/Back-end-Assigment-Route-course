import { injectable } from "tsyringe";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { IPost } from "../interface/post.interface";
import { postModel } from "../model/user.model";

@injectable()
export class PostRepository extends AbstractRepository<IPost> {
    constructor() {
        super(postModel);
    }

}
export default new PostRepository();