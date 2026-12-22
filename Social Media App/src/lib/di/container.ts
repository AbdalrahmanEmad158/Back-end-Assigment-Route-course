import {container} from "tsyringe"
import { TOKENS } from "./tokens"
import { UserService } from "../../app/user/service/user.service"
import { UserController } from "../../app/user/controller/user.controller"
import { UserRepository } from "../../app/user/repository/user.repository"
import { PostRepository } from "../../app/post/repository/post.repository"
import { PostService } from "../../app/post/service/post.service"
import { cacheProvider } from "../cache/init"
import { s3CloudProvide4, s3CloudProvider } from "../cloud/init"
import { initFirebase, initMailJet, initnodemailer } from "../notification/init"
import { PostController } from "../../app/post/controller/post.controller"
import { CommentController } from "../../app/comment/controller/comment.controller"
import { CommentService } from "../../app/comment/service/comment.service"
import { CommentRepository } from "../../app/comment/repository/comment.repository"
import { AuthService } from "../../app/auth/service/auth.service"
import { AuthController } from "../../app/auth/controller/auth.controller"
import { AuthRepository } from "../../app/auth/repository/auth.repository"
import { FriendRequestRepository } from "../../app/user/repository/friend-request.repository"
import { FriendListRepository } from "../../app/user/repository/friend-list.repository"
import { BlockListRepository } from "../../app/user/repository/block-list.repository"
import { GroupRepository } from "../../app/user/repository/group.repository"
import { MessageRepository } from "../../app/user/repository/message.repository"

container.registerSingleton(TOKENS.AuthRepository,AuthRepository)
container.registerSingleton(TOKENS.AuthService,AuthService)
container.registerSingleton(TOKENS.AuthController,AuthController)


container.registerSingleton(TOKENS.UserRepository,UserRepository)
container.registerSingleton(TOKENS.UserService,UserService)
container.registerSingleton(TOKENS.UserController,UserController)


container.registerSingleton(TOKENS.PostRepository,PostRepository)
container.registerSingleton(TOKENS.PostService,PostService)
container.registerSingleton(TOKENS.PostController,PostController)

container.registerSingleton(TOKENS.CommentRepository, CommentRepository)
container.registerSingleton(TOKENS.CommentService, CommentService)
container.registerSingleton(TOKENS.CommentController, CommentController)


container.registerSingleton(TOKENS.FriendRequestRepository, FriendRequestRepository);
container.registerSingleton(TOKENS.FriendListRepository, FriendListRepository);
container.registerSingleton(TOKENS.BlockListRepository, BlockListRepository);
container.registerSingleton(TOKENS.GroupRepository, GroupRepository);
container.registerSingleton(TOKENS.MessageRepository, MessageRepository);




container.registerInstance(TOKENS.CacheProvider, cacheProvider);
container.registerInstance(TOKENS.CloudProvider, s3CloudProvide4);
container.registerInstance(TOKENS.NodeMailerProvider, initnodemailer);
container.registerInstance(TOKENS.MailjetProvider, initMailJet);
container.registerInstance(TOKENS.FirebaseProvider,initFirebase)
export default container

