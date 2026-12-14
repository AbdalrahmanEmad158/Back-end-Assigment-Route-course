# Comments CRUD plan and implementation checklist

Signed-in users with active accounts can read comments on available public posts. Comments and replies share one collection. A root has a null `parentId`. Each reply references its immediate parent on the same post. Replies can have their own replies with no fixed application depth limit.

## API

All routes use the prefix `/api/post/:postId/comment`. Use a JSON body for creation and editing.

| Method | Relative path | Success | Behavior |
| --- | --- | --- | --- |
| POST | `/` | 201 | Create a root with `{"content":"Hello"}` or set `parentId` to the ID of any active comment or reply |
| GET | `/?page=1&limit=10` | 200 | List active root comments, newest first |
| GET | `/:commentId` | 200 | Read a comment or reply |
| GET | `/:commentId/replies?page=1&limit=10` | 200 | List direct replies to any comment or reply, oldest first |
| PATCH | `/:commentId` | 200 | The author can update `content` only |
| DELETE | `/:commentId` | 200 | The selected comment's author or post owner can soft-delete its entire branch |

- Trimmed content must contain 1–200 characters. Omit `parentId` when creating a root. The server assigns the author from the session.
- Closing comments blocks new comments and replies. Existing comments remain readable, editable and deletable under the same permissions.
- Successful responses include `success`, `message` and `data`. Comment fields are `id`, `postId`, `userId`, `parentId`, `content`, `reactionsCounts`, `createdAt` and `updatedAt`. Deletion returns the ID.
- Lists include `pagination` with `page`, `limit`, `total` and `totalPages`. The default page is 1, the default size is 10 and the maximum size is 50. Each list counts only its matching items.
- To expand a thread, request `/:commentId/replies` for each selected reply. Each page contains only its direct children. Deleting a reply preserves its ancestors and sibling branches.
- Invalid input returns 400, missing authentication 401, forbidden actions 403, unavailable or mismatched resources 404, and conflicting writes 409. Unexpected errors return a generic 500.

## Implementation phases

### 1. Interface and model

- [x] Define `IComment` and `CommentDocument` with immutable user, post and optional parent references.
- [x] Validate content, default the nonnegative reaction counter to zero and enable timestamps and soft deletion.
- [x] Index post, parent, deletion status, creation time and ID to support both list orders.

### 2. DTOs and validation

- [x] Build strict Zod schemas for creation and edits. Reject internal fields and reparenting.
- [x] Validate URL IDs and reuse the Posts pagination schema including its overflow check.
- [x] Derive input DTOs with `z.output` and define the public response DTO.

### 3. Repository pattern

- [x] Extend `AbstractRepository<IComment>` and isolate Mongoose queries in repositories.
- [x] Scope reads and mutations to the post, filter active comments and provide sorted lists and matching counts.
- [x] Use conditional writes for parent checks, edits and soft deletion. Count only newly deleted replies.
- [x] Add session-aware post lookup and counter updates to `PostRepository`.

### 4. Dependency injection

- [x] Add tokens and singleton registrations for the comments controller, service and repository.
- [x] Inject both repositories into the service and the service into the controller. Resolve the controller through the container.

### 5. Business logic and errors

- [x] Check the active ancestor chain up to a root on the same post. Block access through a deleted, missing or cyclic chain.
- [x] Restrict editing to the author. Allow the author and post owner to delete.
- [x] Hide unavailable parents and deleted threads. Return explicit response fields and operational errors.

### 6. Transactions and counters

- [x] Save comments and update `commentsCounts` in one MongoDB transaction. The post total includes active replies.
- [x] Coordinate nested reply creation with branch deletion through a conditional write to the direct parent.
- [x] Traverse descendants in batches, counting only newly deleted records across all levels.
- [x] Soft-delete a thread and decrement by the actual number of affected records in one transaction.
- [x] Preserve the legacy `commentsCount` baseline and post edit time. Abort a write if it would produce a negative counter.

### 7. Controller

- [x] Validate params, body and list queries with the existing helper before invoking the service.
- [x] Pass authenticated IDs separately from request DTOs. Match Posts response conventions.

### 8. Routes

- [x] Mount the six routes with `mergeParams: true` under the authenticated post router.
- [x] Inherit active-account checks, cache restrictions and sanitized error handling.

### 9. Automated tests

- [x] Cover all six routes, permissions, disabled comments, invalid fields, ID scoping, pagination, direct model validation and response privacy.
- [x] Exercise concurrent creates, duplicate deletion, reply creation during deletion, closing comments during creation, stale edits and transaction rollback.
- [x] Verify legacy counter handling and prevent negative totals.

### 10. Verification and rollout

- [x] Verify a 12-level conversation, intermediate branch deletion, wide branches, unavailable ancestors and concurrent writes.
- [x] TypeScript check passed. All 46 Comments and 50 Posts tests passed locally.
- [ ] Before deployment, confirm the target database supports transactions and create the declared comment index if automatic index creation is disabled.
- [ ] Check existing counters against any imported comment records before rollout. The feature preserves old totals without backfilling missing records.

## Running the checks

```sh
tsc --noEmit
node --require tsx/cjs --test tests/comments.test.cjs tests/posts.test.cjs
```

The test helper launches disposable MongoDB processes on loopback. The Comments suite starts a single-member replica set. The Posts suite keeps its standalone setup. Set `MONGOD_BINARY` if the MongoDB executable is outside PATH and the standard Windows installation directory.

Creating and deleting comments requires a transaction-capable MongoDB deployment such as a replica set or MongoDB Atlas. A standalone server cannot execute these writes. No application database migration was run.

Images, reactions CRUD, notifications, real-time updates, restoration and permanent deletion remain outside this release.
