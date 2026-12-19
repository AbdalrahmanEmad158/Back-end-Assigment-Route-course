
import container  from "../../../lib/di/container"
import { TOKENS } from "../../../lib/di/tokens"
import { userNotFound } from "../errors"
import { UserRepository } from "../repository/user.repository"

const  userRepository = container.resolve<UserRepository>(TOKENS.UserRepository)
export const GQLUserResolver = async function(parent:any,args:{id:string}) {
    const userId =args.id
    const user = await userRepository.findOneDocument({_id:userId})
   if (!user) {
    throw userNotFound
   }
   return user
 
}