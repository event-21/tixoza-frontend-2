import { ContentModel } from "../models/content.model";

export class ContentService {
  static async getContents(query?: any) {
    return ContentModel.findMany(query);
  }

  static async getContent(query: any) {
    return ContentModel.findOne(query);
  }

  static async createContent(data: any) {
    return ContentModel.create(data);
  }

  static async updateContent(id: string, data: any) {
    return ContentModel.update(id, data);
  }

  static async deleteContent(id: string, userId?: string) {
    return ContentModel.delete(id, userId);
  }

  static async getContentsCount(query?: any) {
    return ContentModel.count(query);
  }
}
export default ContentService;
