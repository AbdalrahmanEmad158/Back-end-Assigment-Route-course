import type { ClientSession, QueryFilter, UpdateQuery } from "mongoose";
import { injectable } from "tsyringe";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import type { GetPostsQueryDto } from "../dto/dto";
import { PostVisibility } from "../enums/post.enums";
import type { IPost } from "../interface/post.interface";
import { postModel, type PostDocument } from "../model/post.model";

// Older posts have neither flag. Never expose an explicitly restricted post.
const active: QueryFilter<IPost> = {
  isDeleted: { $ne: true },
  $or: [{ visibility: PostVisibility.PUBLIC }, { visibility: { $exists: false } }],
};

@injectable()
export class PostRepository extends AbstractRepository<IPost> {
  constructor() {
    super(postModel);
  }

  findActivePostById(postId: string, session?: ClientSession) {
    return this.model.findOne({ ...active, _id: postId }).session(session ?? null).exec();
  }

  // Read and write in the same transaction. Hydration also handles legacy commentsCount.
  changeCommentCount(post: PostDocument, delta: number, session: ClientSession) {
    return this.model.updateOne(
      { ...active, _id: post._id, ...(delta > 0 && { allowsComments: { $ne: false } }) },
      { $set: { commentsCounts: post.commentsCounts + delta } },
      { session, runValidators: true, timestamps: false },
    ).exec();
  }

  findActivePosts({ page, limit }: GetPostsQueryDto) {
    return this.model.find(active).sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit).exec();
  }

  countActivePosts() {
    return this.model.countDocuments(active).exec();
  }

  // Reject a concurrent edit rather than deleting an image another write still uses.
  updateOwnedPost(post: PostDocument, userId: string, update: UpdateQuery<IPost>) {
    return this.findOneAndUpdateDocument(
      { ...active, _id: post._id, userId, __v: post.__v ?? { $exists: false } },
      { ...update, $inc: { __v: 1 } },
    );
  }

  softDeleteOwnedPost(post: PostDocument, userId: string) {
    return this.updateOwnedPost(post, userId, { $set: { isDeleted: true } });
  }
}
