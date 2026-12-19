import { GraphQLNonNull, GraphQLString } from "graphql/type";
import {CreatePostDto} from "../dto/dto"
import { GraphQLBoolean } from "graphql";
export const GQLAddPostArgs = {
   // createPostDto:{type:CreatePostDto}
   content:{type:new GraphQLNonNull(GraphQLString)},
    allowsComments:{type:GraphQLBoolean}
}