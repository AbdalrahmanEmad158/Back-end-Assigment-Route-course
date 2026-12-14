# Posts CRUD plan and implementation checklist

Signed-in users can publish and read public posts. Only the author can edit or soft-delete a post. Friends-only publishing stays disabled until the friendship feature can check accepted friendships.

## API

| Method | Path | Success | Behavior |
| --- | --- | --- | --- |
| POST | `/api/post` | 201 | Create a post owned by the signed-in user |
| GET | `/api/post?page=1&limit=10` | 200 | List active public posts, newest first |
| GET | `/api/post/:postId` | 200 | Read a single active public post |
| PATCH | `/api/post/:postId` | 200 | Edit the author's post |
| DELETE | `/api/post/:postId` | 200 | Set `isDeleted` and return the ID |

Send JSON for text and settings. To include an image, send multipart form data with one `image` file. The API accepts JPEG and PNG up to 5 MiB and 36 million pixels. Text is trimmed and limited to 200 characters. A post needs text, an image, or both.

- `visibility` defaults to `public`. The API rejects `friends` on both create and update.
- `allowsComments` defaults to true. Multipart boolean fields accept the strings `true` and `false`.
- PATCH preserves omitted fields. Use an empty `content` value to clear text and `removeImage: true` to clear an image. Image removal and replacement are mutually exclusive.
- Responses contain `success`, `message`, and `data`. List responses also include `pagination` with `page`, `limit`, `total`, and `totalPages`. The maximum page size is 50.
- Validation errors return 400, missing authentication 401, non-owner mutations 403, unavailable posts 404, concurrent edits 409, oversized images 413, and storage errors 502.

## Implementation tasks

- [x] Rename the post model and align the interface, timestamps, ownership, flags and counters with the DB design.
- [x] Add database validation for nonempty posts and nonnegative counters. Add indexes for listing active posts and filtering by author.
- [x] Derive input DTOs from Zod schemas. Validate request bodies, IDs and pagination, and reject client-controlled internal fields.
- [x] Use the existing tsyringe registrations. Resolve the controller in the router, inject the service, then inject the repository and cloud provider.
- [x] Extend AbstractRepository and remove the extra repository instance. Keep visibility, active status, ownership and version checks in MongoDB queries.
- [x] Support text-only, image-only and combined posts. Validate images with Sharp and use bounded Multer memory storage to avoid local temporary files.
- [x] Store unique keys under `posts/{userId}/`. Return signed read URLs valid for five minutes. Existing links may remain valid until expiry after soft deletion.
- [x] Clean up unsuccessful uploads and replaced images. Preserve images on soft deletion. Log cleanup failures without undoing committed changes.
- [x] Mount the five authenticated routes, enforce author permissions and return explicit response fields.
- [x] Test real HTTP requests with a disposable MongoDB instance and mocked external services. Cover permissions, pagination, legacy documents, privacy, image handling, conflicts and provider failures.

## Verification

Install dependencies and run `tsc --noEmit` and `node --require tsx/cjs --test tests/posts.test.cjs`. The tests launch a local `mongod` in a fresh temporary directory and remove it afterwards. Set `MONGOD_BINARY` if the executable is outside PATH and the standard Windows installation directory.

## Deployment checks and deferred work

- [ ] Verify the target S3 bucket blocks public access and permits the application to upload, read and delete objects in the posts prefix. Verify access with the deployed credentials.
- [ ] Before any database migration, inventory existing post documents. The repository treats missing deletion and visibility fields as active and public. Reads fall back to `commentsCount` and `reactionsCount` when their plural equivalents are missing.
- [ ] If legacy documents exist, back up the collection and separately backfill missing `commentsCounts`, `reactionsCounts`, `isDeleted` and `visibility` without overwriting newer values. Verify totals before removing old fields in a later migration.
- [ ] Add friendship-aware reads and writes only when accepted friendship data is available. Comments, reactions, sharing, feeds, caching, restoration, permanent deletion and multiple images remain outside this milestone.
