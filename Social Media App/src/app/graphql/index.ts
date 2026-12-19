import { createHandler } from "graphql-http/lib/use/express"
import { GraphQLSchema,GraphQLObjectType,GraphQLString , GraphQLBoolean, GraphQLInt, GraphQLID, GraphQLFloat } from "graphql/type"
import { GQLUserType } from "../user/graphql/user.type"
import { GQLUserResolver } from "../user/graphql/user.resolver"
import { GQLUserArgs } from "../user/graphql/user.args"
import { addPostResolver } from "../post/graphql/post.resolver"
import { GQLAddPostArgs } from "../post/graphql/post.args"
import { GQLPostType, PostResponseType } from "../post/graphql/post.type"
const query = new GraphQLObjectType({
    name:"RootQuery",
    fields:{
        user:{
           type:GQLUserType,
           args:GQLUserArgs,
        resolve:GQLUserResolver
        }
    }
})

const mutation = new GraphQLObjectType({
    name:"Rootmutation",
    fields:{
        addPost:{
              type:PostResponseType,
           args:GQLAddPostArgs,
        resolve:addPostResolver
        }
        ,
       /*
         updatePost:{
              type:GQLUserType,
           args:GQLUserArgs,
        resolve:GQLUserResolver
        }
         */
    }
})
const graphQLSchema = new GraphQLSchema({
    query:query,
    mutation:mutation
  
})

export const GraphqlHandler = createHandler({schema:graphQLSchema,
    context:(req)=>{
        return{
            headers:req.headers
        }
    }}
)