"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const otp_model_1 = require("../model/otp.model");
class OtpRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(otp_model_1.Otp);
    }
    async deleteOtpByEmail(email) {
        const otp = await otp_model_1.Otp.deleteMany({ email });
        return otp;
    }
}
exports.default = new OtpRepository();
