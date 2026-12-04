"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerEnums = exports.genderEnums = void 0;
var genderEnums;
(function (genderEnums) {
    genderEnums[genderEnums["MALE"] = 0] = "MALE";
    genderEnums[genderEnums["FEMALE"] = 1] = "FEMALE";
})(genderEnums || (exports.genderEnums = genderEnums = {}));
var providerEnums;
(function (providerEnums) {
    providerEnums[providerEnums["LOCAL"] = 0] = "LOCAL";
    providerEnums[providerEnums["GOOGLE"] = 1] = "GOOGLE";
    providerEnums[providerEnums["FACEBOOK"] = 2] = "FACEBOOK";
})(providerEnums || (exports.providerEnums = providerEnums = {}));
