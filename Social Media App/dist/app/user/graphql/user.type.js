"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GQLUserType = void 0;
const type_1 = require("graphql/type");
exports.GQLUserType = new type_1.GraphQLObjectType({
    name: "UserQuery",
    fields: {
        id: { type: type_1.GraphQLID },
        userName: { type: type_1.GraphQLString, resolve: function (parent) {
                return parent.firstName + " " + parent.lastName;
            }
        },
        email: { type: type_1.GraphQLString },
        age: { type: type_1.GraphQLInt },
        isVerified: { type: type_1.GraphQLBoolean }
    }
});
