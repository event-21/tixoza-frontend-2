import { IDatabaseAdapter } from "./adapters/db.adapter";
import { JsonAdapter } from "./adapters/json.adapter";
import { MongoAdapter } from "./adapters/mongo.adapter";

// Select the active database provider based on the environment flag
const provider = process.env.DATABASE_PROVIDER || "json";

let activeDb: IDatabaseAdapter;

if (provider === "mongodb") {
  activeDb = new MongoAdapter();
} else {
  // Defaults to offline JSON demo mode
  activeDb = new JsonAdapter();
}

export const db = activeDb;
export type { IDatabaseAdapter } from "./adapters/db.adapter";
export { JsonAdapter } from "./adapters/json.adapter";
export { MongoAdapter } from "./adapters/mongo.adapter";
