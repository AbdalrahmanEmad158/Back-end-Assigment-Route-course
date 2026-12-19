import {GraphQLBoolean, GraphQLID, GraphQLInt, GraphQLObjectType, GraphQLString} from "graphql/type";

export const GQLUserType = new GraphQLObjectType({
    name: "UserQuery",
    fields: {
        id: {type: GraphQLID},
        userName: {type: GraphQLString,resolve:function(parent:any)
            {
                return parent.firstName+" "+parent.lastName
            }
        },
        email: {type: GraphQLString},
        age: {type: GraphQLInt},
        isVerified: {type: GraphQLBoolean}
    }
});