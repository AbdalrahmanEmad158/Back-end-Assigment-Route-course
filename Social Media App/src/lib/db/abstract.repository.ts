import { DeleteResult, HydratedDocument, Model ,ProjectionType,QueryFilter,QueryOptions,Types, UpdateQuery} from "mongoose";
export abstract class AbstractRepository<T> {

   protected constructor(protected readonly model : Model<T>) {
    }


     async createDocument(data:Partial<T>) :Promise<HydratedDocument<T>>
     {
    
        return this.model.create(data) 
    }

   async findOneAndUpdateDocument(filter:QueryFilter<T>, newData: UpdateQuery<T>, options: QueryOptions<T>={returnDocument :"after" , runValidators:true }) :Promise<HydratedDocument<T> | null>
     {
        return this.model.findOneAndUpdate(filter, newData, options );
    }

     async deleteDocument(filter:QueryFilter<T>) :Promise<DeleteResult>
     {
        return this.model.deleteOne(filter);
    }

    async findOneDocument(filter:QueryFilter<T>, options?: QueryOptions<T>) :Promise<HydratedDocument<T> | null>
     {
        return this.model.findOne(filter, options);
    }

     async findDocuments(filter:QueryFilter<T>,projection?:ProjectionType<T>, options?: QueryOptions<T>) :Promise<HydratedDocument<T>[] >
     {
        return this.model.find(filter, projection,options,);
    }

    async findOneByIdDocument(id:string, options?: QueryOptions<T>) :Promise<HydratedDocument<T> | null>
     {
        return this.model.findById(id, options);
    }
}