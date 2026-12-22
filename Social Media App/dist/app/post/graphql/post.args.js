"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GQLAddPostArgs = void 0;
const type_1 = require("graphql/type");
const graphql_1 = require("graphql");
exports.GQLAddPostArgs = {
    // createPostDto:{type:CreatePostDto}
    content: { type: new type_1.GraphQLNonNull(type_1.GraphQLString) },
    allowsComments: { type: graphql_1.GraphQLBoolean }
};
