import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { IOtp } from "../interfaces/otp.interface";
import { Otp } from "../model/otp.model";


class OtpRepository extends AbstractRepository<IOtp> {
    constructor() {
        super(Otp);
    }

    async deleteOtpByEmail(email:string): Promise<{deletedCount:number}>
{
 const otp =   await Otp.deleteMany({email})
 return otp
}

}
export default new OtpRepository();
