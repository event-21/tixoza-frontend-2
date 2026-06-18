import mongoose from "mongoose";
import { IDatabaseAdapter } from "./db.adapter";
import { connectToDatabase } from "../mongoose";
import { SCHEMA_NAMES } from "../schema-names";
// Ensure models are registered
import "../models";

export class MongoAdapter implements IDatabaseAdapter {
  private async getModel(modelName: string) {
    await connectToDatabase();
    try {
      return mongoose.model(modelName);
    } catch {
      throw new Error(`Mongoose model '${modelName}' is not registered.`);
    }
  }

  async findMany(modelName: string, query?: any): Promise<any[]> {
    const Model = await this.getModel(modelName);
    
    // Convert Prisma-style queries into Mongo filters
    const filter = this.mapWhereClause(query?.where);
    if (Model.schema.path("deletedAt") && (!query?.where || !("deletedAt" in query.where))) {
      filter.deletedAt = null;
    }
    let mQuery = Model.find(filter);

    // Apply Sorting
    if (query?.orderBy) {
      const sortMap: Record<string, 1 | -1> = {};
      Object.keys(query.orderBy).forEach((key) => {
        sortMap[key] = query.orderBy[key] === "desc" ? -1 : 1;
      });
      mQuery = mQuery.sort(sortMap);
    }

    // Apply Pagination
    if (query?.skip !== undefined) {
      mQuery = mQuery.skip(query.skip);
    }
    if (query?.take !== undefined) {
      mQuery = mQuery.limit(query.take);
    }

    // Resolve Relationships via populate
    if (query?.include) {
      Object.keys(query.include).forEach((relation) => {
        if (query.include[relation]) {
          if (modelName === SCHEMA_NAMES.USER && relation === "role") {
            mQuery = mQuery.populate("roleId");
          }
        }
      });
    }

    const docs = await mQuery.lean().exec();
    const mapped = docs.map((doc) => this.mapFields(doc, modelName, query?.include));

    // Handle manual joins for nested items that are not easy to populate.
    if (query?.include && modelName === SCHEMA_NAMES.ROLE) {
      const UsersModel = await this.getModel(SCHEMA_NAMES.USER);
      for (const item of mapped) {
        if (query.include.permissions) {
          item.permissions = item.permissions || [];
        }
        if (query.include.users) {
          const users = await UsersModel.find({ roleId: item.id, deletedAt: null }).lean().exec();
          item.users = users.map((u) => this.mapFields(u, SCHEMA_NAMES.USER));
        }
      }
    }

    return mapped;
  }

  async findOne(modelName: string, query: any): Promise<any | null> {
    const Model = await this.getModel(modelName);
    const filter = this.mapWhereClause(query.where);
    if (Model.schema.path("deletedAt") && (!query.where || !("deletedAt" in query.where))) {
      filter.deletedAt = null;
    }
    let mQuery = Model.findOne(filter);

    if (query.include) {
      Object.keys(query.include).forEach((relation) => {
        if (query.include[relation]) {
          if (modelName === SCHEMA_NAMES.USER && relation === "role") {
            mQuery = mQuery.populate("roleId");
          }
        }
      });
    }

    const doc = await mQuery.lean().exec();
    if (!doc) return null;

    const mapped = this.mapFields(doc, modelName, query.include);

    // Manual joins for single documents
    if (query.include && modelName === SCHEMA_NAMES.ROLE) {
      const UsersModel = await this.getModel(SCHEMA_NAMES.USER);
      if (query.include.permissions) {
        mapped.permissions = mapped.permissions || [];
      }
      if (query.include.users) {
        const users = await UsersModel.find({ roleId: mapped.id, deletedAt: null }).lean().exec();
        mapped.users = users.map((u) => this.mapFields(u, SCHEMA_NAMES.USER));
      }
    }

    return mapped;
  }

  async create(modelName: string, data: any): Promise<any> {
    const Model = await this.getModel(modelName);
    
    // If id is provided, map to _id for Mongoose
    const docData = { ...data };
    if (docData.id) {
      if (mongoose.Types.ObjectId.isValid(docData.id)) {
        docData._id = new mongoose.Types.ObjectId(docData.id);
      }
      delete docData.id;
    }

    // Convert string keys to ObjectIds for referenced fields
    if (docData.roleId && typeof docData.roleId === "string" && mongoose.Types.ObjectId.isValid(docData.roleId)) {
      docData.roleId = new mongoose.Types.ObjectId(docData.roleId);
    }
    if (docData.userId && typeof docData.userId === "string" && mongoose.Types.ObjectId.isValid(docData.userId)) {
      docData.userId = new mongoose.Types.ObjectId(docData.userId);
    }
    if (docData.createdBy && typeof docData.createdBy === "string" && mongoose.Types.ObjectId.isValid(docData.createdBy)) {
      docData.createdBy = new mongoose.Types.ObjectId(docData.createdBy);
    }
    if (docData.updatedBy && typeof docData.updatedBy === "string" && mongoose.Types.ObjectId.isValid(docData.updatedBy)) {
      docData.updatedBy = new mongoose.Types.ObjectId(docData.updatedBy);
    }
    if (docData.deletedBy && typeof docData.deletedBy === "string" && mongoose.Types.ObjectId.isValid(docData.deletedBy)) {
      docData.deletedBy = new mongoose.Types.ObjectId(docData.deletedBy);
    }

    const doc = new Model(docData);
    await doc.save();
    return this.mapFields(doc.toObject(), modelName);
  }

  async update(modelName: string, id: string, data: any): Promise<any> {
    const Model = await this.getModel(modelName);
    const filter = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { id };

    // Format update data
    const updateData = { ...data };
    delete updateData.id;
    delete updateData._id;

    if (updateData.roleId && typeof updateData.roleId === "string" && mongoose.Types.ObjectId.isValid(updateData.roleId)) {
      updateData.roleId = new mongoose.Types.ObjectId(updateData.roleId);
    }
    if (updateData.userId && typeof updateData.userId === "string" && mongoose.Types.ObjectId.isValid(updateData.userId)) {
      updateData.userId = new mongoose.Types.ObjectId(updateData.userId);
    }
    if (updateData.createdBy && typeof updateData.createdBy === "string" && mongoose.Types.ObjectId.isValid(updateData.createdBy)) {
      updateData.createdBy = new mongoose.Types.ObjectId(updateData.createdBy);
    }
    if (updateData.updatedBy && typeof updateData.updatedBy === "string" && mongoose.Types.ObjectId.isValid(updateData.updatedBy)) {
      updateData.updatedBy = new mongoose.Types.ObjectId(updateData.updatedBy);
    }
    if (updateData.deletedBy && typeof updateData.deletedBy === "string" && mongoose.Types.ObjectId.isValid(updateData.deletedBy)) {
      updateData.deletedBy = new mongoose.Types.ObjectId(updateData.deletedBy);
    }

    const doc = await Model.findOneAndUpdate(filter, updateData, { new: true }).lean().exec();
    if (!doc) {
      throw new Error(`Record with id ${id} not found in model ${modelName}`);
    }
    return this.mapFields(doc, modelName);
  }

  async delete(modelName: string, id: string, userId?: string): Promise<any> {
    const Model = await this.getModel(modelName);
    const filter = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { id };
    
    let doc;
    if (Model.schema.path("deletedAt")) {
      const updateData: any = {
        deletedAt: new Date(),
      };
      if (userId && mongoose.Types.ObjectId.isValid(userId)) {
        updateData.deletedBy = new mongoose.Types.ObjectId(userId);
      }
      doc = await Model.findOneAndUpdate(filter, updateData, { new: true }).lean().exec();
    } else {
      doc = await Model.findOneAndDelete(filter).lean().exec();
    }

    if (!doc) {
      throw new Error(`Record with id ${id} not found in model ${modelName}`);
    }
    return this.mapFields(doc, modelName);
  }

  async count(modelName: string, query?: any): Promise<number> {
    const Model = await this.getModel(modelName);
    const filter = this.mapWhereClause(query?.where);
    if (Model.schema.path("deletedAt") && (!query?.where || !("deletedAt" in query.where))) {
      filter.deletedAt = null;
    }
    return Model.countDocuments(filter);
  }

  // Translates Prisma-style where clause to Mongoose query criteria
  private mapWhereClause(where: any): any {
    if (!where) return {};
    const filter: any = {};

    for (const key in where) {
      const val = where[key];
      // Translate ID queries
      const targetKey = key === "id" ? "_id" : key;

      if (val && typeof val === "object" && !Array.isArray(val)) {
        if ("equals" in val) {
          filter[targetKey] = this.formatValue(val.equals, key);
        } else if ("contains" in val) {
          const mode = val.mode === "insensitive" ? "i" : "";
          filter[targetKey] = new RegExp(val.contains, mode);
        } else if ("in" in val) {
          filter[targetKey] = { $in: val.in.map((item: any) => this.formatValue(item, key)) };
        } else {
          filter[targetKey] = val;
        }
      } else {
        filter[targetKey] = this.formatValue(val, key);
      }
    }
    return filter;
  }

  private formatValue(value: any, key: string): any {
    // If the key indicates an ID reference, cast to mongoose ObjectId
    if (["id", "roleId", "userId"].includes(key) && typeof value === "string" && mongoose.Types.ObjectId.isValid(value)) {
      return new mongoose.Types.ObjectId(value);
    }
    return value;
  }

  // Maps Mongo _id to id and populated documents to clean JSON entities
  private mapFields(doc: any, modelName: string, include?: any): any {
    if (!doc) return doc;
    const item = { ...doc };

    if (item._id) {
      item.id = item._id.toString();
      delete item._id;
    }

    // Cast relation IDs back to string formats
    if (item.roleId && item.roleId instanceof mongoose.Types.ObjectId) {
      item.roleId = item.roleId.toString();
    }
    if (item.userId && item.userId instanceof mongoose.Types.ObjectId) {
      item.userId = item.userId.toString();
    }
    if (item.createdBy && item.createdBy instanceof mongoose.Types.ObjectId) {
      item.createdBy = item.createdBy.toString();
    }
    if (item.updatedBy && item.updatedBy instanceof mongoose.Types.ObjectId) {
      item.updatedBy = item.updatedBy.toString();
    }
    if (item.deletedBy && item.deletedBy instanceof mongoose.Types.ObjectId) {
      item.deletedBy = item.deletedBy.toString();
    }

    // If role relation was populated by Mongoose
    if (modelName === SCHEMA_NAMES.USER && item.roleId && typeof item.roleId === "object" && include?.role) {
      item.role = this.mapFields(item.roleId, SCHEMA_NAMES.ROLE);
      item.roleId = item.role.id;
    }

    return item;
  }
}
