import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import "./models"; // Ensure models are registered
import { getDefaultRolePermissions } from "../security/role-access";
import { SCHEMA_NAMES } from "./schema-names";

const MONGODB_URI = process.env.DATABASE_URL || "mongodb://localhost:27017/enterprise_platform";

interface MongooseCached {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

let cached = (globalThis as unknown as { mongoose: MongooseCached }).mongoose;

if (!cached) {
  cached = (globalThis as unknown as { mongoose: MongooseCached }).mongoose = { conn: null, promise: null };
}

async function seedMongoDatabase() {
  try {
    const Role = mongoose.model(SCHEMA_NAMES.ROLE);
    const User = mongoose.model(SCHEMA_NAMES.USER);
    const Permission = mongoose.model(SCHEMA_NAMES.PERMISSION);
    const Doctor = mongoose.model(SCHEMA_NAMES.DOCTOR);
    const Content = mongoose.model(SCHEMA_NAMES.CONTENT);

    const DATA_DIR = path.join(process.cwd(), "src/server/database/data");

    const loadJson = (modelName: string) => {
      const filePath = path.join(DATA_DIR, `${modelName.toLowerCase()}.json`);
      if (fs.existsSync(filePath)) {
        try {
          return JSON.parse(fs.readFileSync(filePath, "utf-8"));
        } catch (e) {
          console.error(`Failed to parse seed file for ${modelName}:`, e);
        }
      }
      return [];
    };

    // 1. Seed Roles
    const roleCount = await Role.countDocuments();
    if (roleCount === 0) {
      console.log("Seeding MongoDB Roles...");
      const roles = loadJson(SCHEMA_NAMES.ROLE);
      for (const r of roles) {
        const idMap: Record<string, string> = {
          "role-super-admin": "60c72b2f9b1d8a2b3c4d5e01",
          "role-admin": "60c72b2f9b1d8a2b3c4d5e02",
          "role-manager": "60c72b2f9b1d8a2b3c4d5e03",
          "role-staff": "60c72b2f9b1d8a2b3c4d5e04",
        };
        const mId = idMap[r.id] || new mongoose.Types.ObjectId().toString();
        await Role.create({
          _id: new mongoose.Types.ObjectId(mId),
          name: r.name,
          description: r.description,
          permissions: Array.isArray(r.permissions) ? r.permissions : getDefaultRolePermissions(r.name || r.id),
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        });
      }
    }

    const existingRoles = await Role.find().lean().exec();
    for (const role of existingRoles) {
      if (!Array.isArray((role as any).permissions) || (role as any).permissions.length === 0) {
        await Role.updateOne(
          { _id: (role as any)._id },
          { $set: { permissions: getDefaultRolePermissions((role as any).name || (role as any)._id.toString()) } }
        );
      }
    }

    // 2. Seed Users
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log("Seeding MongoDB Users...");
      const users = loadJson(SCHEMA_NAMES.USER);
      for (const u of users) {
        const roleIdMap: Record<string, string> = {
          "role-super-admin": "60c72b2f9b1d8a2b3c4d5e01",
          "role-admin": "60c72b2f9b1d8a2b3c4d5e02",
          "role-manager": "60c72b2f9b1d8a2b3c4d5e03",
          "role-staff": "60c72b2f9b1d8a2b3c4d5e04",
        };
        const userIdMap: Record<string, string> = {
          "user-super-admin": "60c72b2f9b1d8a2b3c4d5e11",
          "user-admin": "60c72b2f9b1d8a2b3c4d5e12",
          "user-staff": "60c72b2f9b1d8a2b3c4d5e13",
        };
        const uId = userIdMap[u.id] || new mongoose.Types.ObjectId().toString();
        const rId = roleIdMap[u.roleId] || new mongoose.Types.ObjectId().toString();
        await User.create({
          _id: new mongoose.Types.ObjectId(uId),
          email: u.email,
          passwordHash: u.passwordHash,
          firstName: u.firstName,
          lastName: u.lastName,
          roleId: new mongoose.Types.ObjectId(rId),
          status: u.status,
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        });
      }
    }

    // 3. Seed Permissions
    const permCount = await Permission.countDocuments();
    if (permCount === 0) {
      console.log("Seeding MongoDB Permissions...");
      const permissions = loadJson(SCHEMA_NAMES.PERMISSION);
      const roleIdMap: Record<string, string> = {
        "role-super-admin": "60c72b2f9b1d8a2b3c4d5e01",
        "role-admin": "60c72b2f9b1d8a2b3c4d5e02",
        "role-manager": "60c72b2f9b1d8a2b3c4d5e03",
        "role-staff": "60c72b2f9b1d8a2b3c4d5e04",
      };
      for (const p of permissions) {
        const rId = roleIdMap[p.roleId] || new mongoose.Types.ObjectId().toString();
        await Permission.create({
          roleId: new mongoose.Types.ObjectId(rId),
          module: p.module,
          action: p.action,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        });
      }
    }

    // 4. Seed Doctors
    const docCount = await Doctor.countDocuments();
    if (docCount === 0) {
      console.log("Seeding MongoDB Doctors...");
      const doctors = loadJson(SCHEMA_NAMES.DOCTOR);
      for (const d of doctors) {
        await Doctor.create({
          name: d.name,
          email: d.email,
          phone: d.phone,
          department: d.department,
          specialization: d.specialization,
          status: d.status,
          rating: d.rating,
          bio: d.bio,
          avatar: d.avatar,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        });
      }
    }

    // 5. Seed Content
    const contentCount = await Content.countDocuments();
    if (contentCount === 0) {
      console.log("Seeding MongoDB CMS Content...");
      const content = loadJson(SCHEMA_NAMES.CONTENT);
      for (const c of content) {
        await Content.create({
          slug: c.slug,
          title: c.title,
          body: c.body,
          category: c.category,
          status: c.status,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        });
      }
    }

    console.log("MongoDB Database seeded successfully.");
  } catch (err) {
    console.error("Failed to seed MongoDB database:", err);
  }
}

export async function connectToDatabase() {
  // If JSON adapter is used, we do not need to connect to Mongoose
  if (process.env.DATABASE_PROVIDER !== "mongodb") {
    return null;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((m) => {
      console.log("Mongoose connected successfully to database.");
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
    // Perform database seed check
    await seedMongoDatabase();
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
