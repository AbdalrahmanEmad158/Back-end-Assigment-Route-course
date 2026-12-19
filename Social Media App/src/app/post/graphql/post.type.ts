import {GraphQLBoolean, GraphQLID, GraphQLInt, GraphQLObjectType, GraphQLString} from "graphql/type";
import { GQLUserType } from "../../user/graphql/user.type";

export const GQLPostType = new GraphQLObjectType({
    name: "PostQuery",
    fields: {
        id: {type: GraphQLID},
        content: {type: GraphQLString},
        allowsComments: {type: GraphQLBoolean},
        user: {type: GQLUserType},
        createdAt: {type: GraphQLString},
        updatedAt: {type: GraphQLString},
    }
})
export const PostResponseType = new GraphQLObjectType({
    name: 'PostResponse',
    fields: {
        message: {type: GraphQLString},
        success: {type: GraphQLBoolean},
        data: {type: GQLPostType}
    }
})