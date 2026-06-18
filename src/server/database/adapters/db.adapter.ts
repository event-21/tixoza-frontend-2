/**
 * IDatabaseAdapter Interface
 * Defines standard CRUD operations for plugging in different database adapters
 * (e.g. MongoAdapter via Mongoose, Local JSON Adapter).
 */

export interface IDatabaseAdapter {
  findMany(model: string, query?: {
    where?: any;
    orderBy?: any;
    skip?: number;
    take?: number;
    include?: any;
  }): Promise<any[]>;

  findOne(model: string, query: {
    where: any;
    include?: any;
  }): Promise<any | null>;

  create(model: string, data: any): Promise<any>;

  update(model: string, id: string, data: any): Promise<any>;

  delete(model: string, id: string, userId?: string): Promise<any>;

  count(model: string, query?: {
    where?: any;
  }): Promise<number>;
}
