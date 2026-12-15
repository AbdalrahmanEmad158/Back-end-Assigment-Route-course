import { HydratedDocument } from "mongoose";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { IUser } from "../interfaces/user.interface";
import { userDocument, userModel } from "../model/user.model";
import { injectable } from "tsyringe";

@injectable()
 export class UserRepository extends AbstractRepository<IUser> {
 
    constructor() {
        super(userModel);
    }
   
    async findUserByEmail(email: string): Promise< userDocument| null> {
        return userModel.findOne({ email }); 
        //  return this.findOneDocument({ email });   
    }
}


