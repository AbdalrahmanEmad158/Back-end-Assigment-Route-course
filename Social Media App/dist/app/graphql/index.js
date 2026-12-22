"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GraphqlHandler = void 0;
const express_1 = require("graphql-http/lib/use/express");
const type_1 = require("graphql/type");
const user_type_1 = require("../user/graphql/user.type");
const user_resolver_1 = require("../user/graphql/user.resolver");
const user_args_1 = require("../user/graphql/user.args");
const post_resolver_1 = require("../post/graphql/post.resolver");
const post_args_1 = require("../post/graphql/post.args");
const post_type_1 = require("../post/graphql/post.type");
const query = new type_1.GraphQLObjectType({
    name: "RootQuery",
    fields: {
        user: {
            type: user_type_1.GQLUserType,
            args: user_args_1.GQLUserArgs,
            resolve: user_resolver_1.GQLUserResolver
        }
    }
});
const mutation = new type_1.GraphQLObjectType({
    name: "Rootmutation",
    fields: {
        addPost: {
            type: post_type_1.PostResponseType,
            args: post_args_1.GQLAddPostArgs,
            resolve: post_resolver_1.addPostResolver
        },
        /*
          updatePost:{
               type:GQLUserType,
            args:GQLUserArgs,
         resolve:GQLUserResolver
         }
          */
    }
});
const graphQLSchema = new type_1.GraphQLSchema({
    query: query,
    mutation: mutation
});
exports.GraphqlHandler = (0, express_1.createHandler)({ schema: graphQLSchema,
    context: (req) => {
        return {
            headers: req.headers
        };
    } });
