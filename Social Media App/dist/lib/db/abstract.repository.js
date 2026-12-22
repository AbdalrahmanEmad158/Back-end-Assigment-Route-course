"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AbstractRepository = void 0;
class AbstractRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    async createDocument(data) {
        return this.model.create(data);
    }
    async findOneAndUpdateDocument(filter, newData, options = { returnDocument: "after", runValidators: true }) {
        return this.model.findOneAndUpdate(filter, newData, options);
    }
    async deleteDocument(filter) {
        return this.model.deleteOne(filter);
    }
    async findOneDocument(filter, options) {
        return this.model.findOne(filter, options);
    }
    async findDocuments(filter, projection, options) {
        return this.model.find(filter, projection, options);
    }
    async findOneByIdDocument(id, options) {
        return this.model.findById(id, options);
    }
}
exports.AbstractRepository = AbstractRepository;
