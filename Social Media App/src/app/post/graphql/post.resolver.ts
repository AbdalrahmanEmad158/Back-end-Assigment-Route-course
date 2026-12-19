
import { Types } from "mongoose"
import container  from "../../../lib/di/container"
import { TOKENS } from "../../../lib/di/tokens"
import { CreatePostDto } from "../dto/dto"
import { PostService } from "../service/post.service"
import { postChanged, postNotCreated } from "../errors"
import { UserRepository } from "../../user/repository/user.repository"
import { IUser } from "../../user/interfaces/user.interface"
import { userDocument } from "../../user/model/user.model"
import { graphQlAuthGuard } from "../../../lib/auth/guard"

const  postService = container.resolve<PostService>(TOKENS.PostService)
const  userRepository = container.resolve<UserRepository>(TOKENS.UserRepository)


export const addPostResolver = async function(parent:any,args:CreatePostDto,context:any) {
    const payload = graphQlAuthGuard(context)
    const headers = context.headers
      console.log("context"+context)
    console.log("headers"+headers)
    const userId = new Types.ObjectId(payload.sub)
    const post = await postService.createPost(args,userId);
    if (!post) {
        throw postNotCreated
    }
    const user = userRepository.findOneDocument({_id:userId})
    post.user = user as unknown as IUser
    return {message:"post created successful",success:true,data:post};
  
 
}