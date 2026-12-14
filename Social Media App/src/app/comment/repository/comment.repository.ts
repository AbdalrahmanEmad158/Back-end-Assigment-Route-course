import type { ClientSession } from "mongoose";
import { injectable } from "tsyringe";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import type { GetCommentsQueryDto } from "../dto/dto";
import type { IComment } from "../interface/comment.interface";
import { commentModel, type CommentDocument } from "../model/comment.model";

@injectable()
export class CommentRepository extends AbstractRepository<IComment> {
  constructor() {
    super(commentModel);
  }

  transaction<T>(work: (session: ClientSession) => Promise<T>) {
    return this.model.db.transaction(work);
  }

  createComment(data: Pick<IComment, "content" | "postId" | "userId" | "parentId">, session: ClientSession) {
    return new this.model(data).save({ session });
  }

  findActiveCommentById(postId: string, commentId: string, session?: ClientSession) {
    return this.model.findOne({ _id: commentId, postId, isDeleted: false })
      .session(session ?? null).exec();
  }

  async hasActiveRoot(comment: CommentDocument, session?: ClientSession) {
    // Each node has one parent. A broken or cyclic chain cannot reach a live root.
    const active = { postId: comment.postId, isDeleted: false };
    const query = this.model.aggregate([
      { $match: { ...active, _id: comment._id } },
      { $graphLookup: {
        from: this.model.collection.name,
        startWith: "$parentId",
        connectFromField: "parentId",
        connectToField: "_id",
        restrictSearchWithMatch: active,
        as: "ancestors",
      } },
      { $match: { ancestors: { $elemMatch: { parentId: null } } } },
      { $project: { _id: 1 } },
    ]);
    if (session) query.session(session);
    return (await query.exec()).length > 0;
  }

  private list(postId: string, parentId: string | null, { page, limit }: GetCommentsQueryDto) {
    const direction = parentId ? 1 : -1;
    return this.model.find({ postId, parentId, isDeleted: false })
      .sort({ createdAt: direction, _id: direction })
      .skip((page - 1) * limit).limit(limit).exec();
  }

  findActiveComments(postId: string, query: GetCommentsQueryDto) {
    return this.list(postId, null, query);
  }

  findActiveReplies(postId: string, parentId: string, query: GetCommentsQueryDto) {
    return this.list(postId, parentId, query);
  }

  countActiveComments(postId: string) {
    return this.model.countDocuments({ postId, parentId: null, isDeleted: false }).exec();
  }

  countActiveReplies(postId: string, parentId: string) {
    return this.model.countDocuments({ postId, parentId, isDeleted: false }).exec();
  }

  private current(comment: CommentDocument) {
    return {
      _id: comment._id, postId: comment.postId, userId: comment.userId,
      isDeleted: false, __v: comment.__v,
    };
  }

  // A concurrent parent deletion must conflict with a new reply in this transaction.
  lockParent(parent: CommentDocument, session: ClientSession) {
    return this.model.updateOne(
      this.current(parent),
      { $inc: { __v: 1 } },
      {
         session,
         timestamps: false  //لأن إضافة شخص ردًا على تعليقي لا تعني أنني عدلت محتوى تعليقي.
        },
    ).exec();
  }

  updateOwnedComment(comment: CommentDocument, userId: string, content: string) {
    return this.findOneAndUpdateDocument(
      { ...this.current(comment), userId },
      { $set: { content }, $inc: { __v: 1 } },
    );
  }

  softDeleteComment(comment: CommentDocument, session: ClientSession) {
    return this.model.updateOne(
      this.current(comment),
      { $set: { isDeleted: true }, $inc: { __v: 1 } },
      { session },
    ).exec();
  }

  async softDeleteDescendants(comment: CommentDocument, session: ClientSession) {
    const active = { postId: comment.postId, isDeleted: false };
    const pending = [comment._id];
    const batchSize = 500;
    let removed = 0;

    // Walk the branch in batches without building the whole tree in memory.
    while (pending.length) {
      const parents = pending.splice(-batchSize);
      const children = await this.model.find({ ...active, parentId: { $in: parents } })
        .select("_id").limit(batchSize).session(session).lean().exec();
      if (!children.length) continue;

      const ids = children.map(child => child._id);
      const result = await this.model.updateMany(
        { ...active, _id: { $in: ids } },
        { $set: { isDeleted: true }, $inc: { __v: 1 } },
        { session },
      ).exec();
      removed += result.modifiedCount;
      // A full batch may have more siblings. Already deleted children are filtered out.
      if (children.length === batchSize) pending.push(...parents);
      pending.push(...ids);
    }
    return removed;
  }
}
