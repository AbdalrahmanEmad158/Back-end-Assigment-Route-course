"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostResponseType = exports.GQLPostType = void 0;
const type_1 = require("graphql/type");
const user_type_1 = require("../../user/graphql/user.type");
exports.GQLPostType = new type_1.GraphQLObjectType({
    name: "PostQuery",
    fields: {
        id: { type: type_1.GraphQLID },
        content: { type: type_1.GraphQLString },
        allowsComments: { type: type_1.GraphQLBoolean },
        user: { type: user_type_1.GQLUserType },
        createdAt: { type: type_1.GraphQLString },
        updatedAt: { type: type_1.GraphQLString },
    }
});
exports.PostResponseType = new type_1.GraphQLObjectType({
    name: 'PostResponse',
    fields: {
        message: { type: type_1.GraphQLString },
        success: { type: type_1.GraphQLBoolean },
        data: { type: exports.GQLPostType }
    }
});
