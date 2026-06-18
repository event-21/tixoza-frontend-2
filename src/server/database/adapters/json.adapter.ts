import fs from "fs";
import path from "path";
import crypto from "crypto";
import { IDatabaseAdapter } from "./db.adapter";
import { getDefaultRolePermissions } from "../../security/role-access";
import { SCHEMA_NAMES } from "../schema-names";

// Base folder for JSON database storage
const DATA_DIR = path.join(process.cwd(), "src/server/database/data");

export class JsonAdapter implements IDatabaseAdapter {
  constructor() {
    this.ensureDirectoryExists();
    this.seedDatabaseIfNeeded();
  }

  private ensureDirectoryExists() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private getFilePath(model: string): string {
    return path.join(DATA_DIR, `${model.toLowerCase()}.json`);
  }

  private readData(model: string): any[] {
    const filePath = this.getFilePath(model);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify([], null, 2));
      return [];
    }
    try {
      const data = fs.readFileSync(filePath, "utf-8");
      const items = JSON.parse(data);
      if (
        Array.isArray(items) &&
        (
          [
            SCHEMA_NAMES.USER,
            SCHEMA_NAMES.ROLE,
            SCHEMA_NAMES.DOCTOR,
            SCHEMA_NAMES.CONTENT,
            SCHEMA_NAMES.PERMISSION
          ] as string[]
        ).includes(model)
      ) {
        return items.map(item => ({
          deletedAt: null,
          createdBy: null,
          updatedBy: null,
          deletedBy: null,
          ...item
        }));
      }
      return items;
    } catch (e) {
      console.error(`Error reading database file for ${model}:`, e);
      return [];
    }
  }

  private writeData(model: string, data: any[]): void {
    const filePath = this.getFilePath(model);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }

  // Helper hash password using standard Node.js crypto (SHA-256)
  static hashPassword(password: string): string {
    return crypto.createHash("sha256").update(password).digest("hex");
  }

  private seedDatabaseIfNeeded() {
    // 1. Seed Roles
    const rolesPath = this.getFilePath(SCHEMA_NAMES.ROLE);
    let roles: any[] = [];
    if (!fs.existsSync(rolesPath) || this.readData(SCHEMA_NAMES.ROLE).length === 0) {
      roles = [
        {
          id: "role-super-admin",
          name: "Super Admin",
          description: "System Owner with bypass for all permissions",
          permissions: getDefaultRolePermissions("Super Admin"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "role-admin",
          name: "Admin",
          description: "Administrator with access to all management modules",
          permissions: getDefaultRolePermissions("Admin"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "role-manager",
          name: "Manager",
          description: "Standard business manager with moderate read/write rights",
          permissions: getDefaultRolePermissions("Manager"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "role-staff",
          name: "Staff",
          description: "Operational staff members",
          permissions: getDefaultRolePermissions("Staff"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      this.writeData(SCHEMA_NAMES.ROLE, roles);
    } else {
      roles = this.readData(SCHEMA_NAMES.ROLE);
      const hydratedRoles = roles.map((role) => ({
        ...role,
        permissions: Array.isArray(role.permissions) ? role.permissions : getDefaultRolePermissions(role.name || role.id),
      }));
      if (JSON.stringify(hydratedRoles) !== JSON.stringify(roles)) {
        this.writeData(SCHEMA_NAMES.ROLE, hydratedRoles);
      }
      roles = hydratedRoles;
    }

    // 2. Seed Users
    const usersPath = this.getFilePath(SCHEMA_NAMES.USER);
    if (!fs.existsSync(usersPath) || this.readData(SCHEMA_NAMES.USER).length === 0) {
      const users = [
        {
          id: "user-super-admin",
          email: "superadmin@enterprise.com",
          passwordHash: JsonAdapter.hashPassword("SuperAdmin123!"),
          firstName: "Principal",
          lastName: "Architect",
          roleId: "role-super-admin",
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "user-admin",
          email: "admin@enterprise.com",
          passwordHash: JsonAdapter.hashPassword("Admin123!"),
          firstName: "John",
          lastName: "Doe",
          roleId: "role-admin",
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "user-staff",
          email: "staff@enterprise.com",
          passwordHash: JsonAdapter.hashPassword("Staff123!"),
          firstName: "Jane",
          lastName: "Smith",
          roleId: "role-staff",
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      this.writeData(SCHEMA_NAMES.USER, users);
    }

    // 3. Seed Permissions (for role-admin and role-manager)
    const permissionsPath = this.getFilePath(SCHEMA_NAMES.PERMISSION);
    if (!fs.existsSync(permissionsPath) || this.readData(SCHEMA_NAMES.PERMISSION).length === 0) {
      const permissions: any[] = [];
      const modules = ["users", "roles", "permissions", "doctors", "departments", "blogs", "settings", "reports", "audit-logs", "media"];
      const actions = ["view", "create", "edit", "delete", "export", "import", "approve", "assign"];

      // Admin role gets almost all permissions
      modules.forEach((mod) => {
        actions.forEach((act) => {
          permissions.push({
            id: `perm-${mod}-${act}-admin`,
            roleId: "role-admin",
            module: mod,
            action: act,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        });
      });

      // Manager role gets view and some edit
      modules.forEach((mod) => {
        permissions.push({
          id: `perm-${mod}-view-manager`,
          roleId: "role-manager",
          module: mod,
          action: "view",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        if (["doctors", "blogs"].includes(mod)) {
          permissions.push({
            id: `perm-${mod}-create-manager`,
            roleId: "role-manager",
            module: mod,
            action: "create",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          permissions.push({
            id: `perm-${mod}-edit-manager`,
            roleId: "role-manager",
            module: mod,
            action: "edit",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      });

      this.writeData(SCHEMA_NAMES.PERMISSION, permissions);
    }

    // 4. Seed Doctors
    const doctorsPath = this.getFilePath(SCHEMA_NAMES.DOCTOR);
    if (!fs.existsSync(doctorsPath) || this.readData(SCHEMA_NAMES.DOCTOR).length === 0) {
      const doctors = [
        {
          id: "doc-1",
          name: "Dr. Sarah Jenkins",
          email: "sarah.jenkins@enterprise.com",
          phone: "+1 (555) 019-2834",
          department: "Cardiology",
          specialization: "Heart Failure Specialist",
          status: "active",
          rating: 4.9,
          bio: "Dr. Jenkins has over 12 years of experience specializing in cardiovascular health.",
          avatar: "/assets/avatar-1.jpg",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "doc-2",
          name: "Dr. Marcus Vance",
          email: "marcus.vance@enterprise.com",
          phone: "+1 (555) 012-9844",
          department: "Neurology",
          specialization: "Neurosurgery Expert",
          status: "active",
          rating: 4.8,
          bio: "Specializing in complex brain surgeries and neurological disorders.",
          avatar: "/assets/avatar-2.jpg",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "doc-3",
          name: "Dr. Emily Zhang",
          email: "emily.zhang@enterprise.com",
          phone: "+1 (555) 018-4532",
          department: "Pediatrics",
          specialization: "Pediatric Primary Care",
          status: "active",
          rating: 5.0,
          bio: "Caring for children from infancy through young adulthood with passion.",
          avatar: "/assets/avatar-3.jpg",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      this.writeData(SCHEMA_NAMES.DOCTOR, doctors);
    }

    // 5. Seed CMS Content
    const contentPath = this.getFilePath(SCHEMA_NAMES.CONTENT);
    if (!fs.existsSync(contentPath) || this.readData(SCHEMA_NAMES.CONTENT).length === 0) {
      const content = [
        {
          id: "cms-home",
          slug: "home",
          title: "Leading Medical Excellence & Patient-First Care",
          body: JSON.stringify({
            heroTitle: "World-Class Medical Care for a Healthier Life",
            heroSubtitle: "Empowering communities with advanced clinical diagnostics, expert physicians, and dynamic treatment centers.",
            servicesTitle: "Our Premier Medical Specialties",
            servicesSubtitle: "Bringing the highest standards of professional clinical support close to you.",
          }),
          category: "page",
          status: "published",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "cms-about",
          slug: "about",
          title: "About Our Healthcare Platform",
          body: JSON.stringify({
            historyTitle: "A Decade of Exceptional Service",
            historyBody: "Founded in 2016, our medical center has grown into a leading regional hospital network with over 150 practitioners.",
            visionTitle: "Our Mission & Core Values",
            visionBody: "Compassion, integrity, accountability, and clinical innovation guide every decision we make.",
          }),
          category: "page",
          status: "published",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      this.writeData(SCHEMA_NAMES.CONTENT, content);
    }
  }

  async findMany(model: string, query?: any): Promise<any[]> {
    let items = this.readData(model);

    // Apply where filter
    if (query?.where) {
      items = items.filter((item) => this.matchCriteria(item, query.where));
    }

    // Filter out soft-deleted items if the schema supports deletedAt and it's not queried explicitly
    if (items.length > 0 && "deletedAt" in items[0]) {
      if (!query?.where || !("deletedAt" in query.where)) {
        items = items.filter((item) => item.deletedAt === null || item.deletedAt === undefined);
      }
    }

    // Apply sorting
    if (query?.orderBy) {
      const orderKeys = Object.keys(query.orderBy);
      if (orderKeys.length > 0) {
        const key = orderKeys[0];
        const dir = query.orderBy[key] === "desc" ? -1 : 1;
        items.sort((a, b) => {
          if (a[key] < b[key]) return -1 * dir;
          if (a[key] > b[key]) return 1 * dir;
          return 0;
        });
      }
    }

    // Apply pagination
    const skip = query?.skip || 0;
    const take = query?.take;
    if (take !== undefined) {
      items = items.slice(skip, skip + take);
    }

    // Apply relations (include)
    if (query?.include) {
      items = items.map((item) => this.resolveRelations(model, item, query.include));
    }

    return items;
  }

  async findOne(model: string, query: any): Promise<any | null> {
    let items = this.readData(model);
    
    // Filter out soft-deleted items if not queried explicitly
    if (items.length > 0 && "deletedAt" in items[0]) {
      if (!query?.where || !("deletedAt" in query.where)) {
        items = items.filter((item) => item.deletedAt === null || item.deletedAt === undefined);
      }
    }

    const item = items.find((item) => this.matchCriteria(item, query.where));
    if (!item) return null;

    if (query.include) {
      return this.resolveRelations(model, item, query.include);
    }
    return item;
  }

  async create(model: string, data: any): Promise<any> {
    const items = this.readData(model);
    const newItem = {
      id: data.id || `${model.toLowerCase()}-${crypto.randomUUID()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    items.push(newItem);
    this.writeData(model, items);
    return newItem;
  }

  async update(model: string, id: string, data: any): Promise<any> {
    const items = this.readData(model);
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Record with id ${id} not found in ${model}`);
    }
    const updatedItem = {
      ...items[index],
      ...data,
      id, // Preserve original ID
      updatedAt: new Date().toISOString(),
    };
    items[index] = updatedItem;
    this.writeData(model, items);
    return updatedItem;
  }

  async delete(model: string, id: string, userId?: string): Promise<any> {
    const items = this.readData(model);
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Record with id ${id} not found in ${model}`);
    }
    const targetItem = items[index];

    if ("deletedAt" in targetItem) {
      // Soft delete
      targetItem.deletedAt = new Date().toISOString();
      if (userId) {
        targetItem.deletedBy = userId;
      }
      this.writeData(model, items);
      return targetItem;
    } else {
      // Hard delete
      const deletedItem = items[index];
      const updatedItems = items.filter((item) => item.id !== id);
      this.writeData(model, updatedItems);
      return deletedItem;
    }
  }

  async count(model: string, query?: any): Promise<number> {
    let items = this.readData(model);
    if (query?.where) {
      items = items.filter((item) => this.matchCriteria(item, query.where));
    }
    // Filter out soft-deleted items if not queried explicitly
    if (items.length > 0 && "deletedAt" in items[0]) {
      if (!query?.where || !("deletedAt" in query.where)) {
        items = items.filter((item) => item.deletedAt === null || item.deletedAt === undefined);
      }
    }
    return items.length;
  }

  // Simulate simple Prisma queries
  private matchCriteria(item: any, criteria: any): boolean {
    for (const key in criteria) {
      const rule = criteria[key];
      if (rule && typeof rule === "object" && !Array.isArray(rule)) {
        // e.g. { email: { equals: "foo" } } or { name: { contains: "bar", mode: "insensitive" } }
        if ("equals" in rule) {
          if (item[key] !== rule.equals) return false;
        }
        if ("contains" in rule) {
          const val = (item[key] || "").toString();
          const target = rule.contains.toString();
          if (rule.mode === "insensitive") {
            if (!val.toLowerCase().includes(target.toLowerCase())) return false;
          } else {
            if (!val.includes(target)) return false;
          }
        }
        if ("in" in rule) {
          if (!rule.in.includes(item[key])) return false;
        }
      } else {
        // Direct match: { email: "foo@bar.com" }
        if (item[key] !== rule) return false;
      }
    }
    return true;
  }

  // Simulate SQL Joins (relationships) inside JSON collections
  private resolveRelations(model: string, item: any, include: any): any {
    const result = { ...item };

    for (const key in include) {
      if (include[key]) {
        if (model === SCHEMA_NAMES.USER && key === "role") {
          const roles = this.readData(SCHEMA_NAMES.ROLE);
          result.role = roles.find((r) => r.id === item.roleId) || null;
        }
        if (model === SCHEMA_NAMES.ROLE && key === "permissions") {
          if (Array.isArray(item.permissions)) {
            result.permissions = item.permissions;
          } else {
            const permissions = this.readData(SCHEMA_NAMES.PERMISSION);
            result.permissions = permissions
              .filter((p) => p.roleId === item.id)
              .map((p) => ({ module: p.module, action: p.action }));
          }
        }
        if (model === SCHEMA_NAMES.ROLE && key === "users") {
          const users = this.readData(SCHEMA_NAMES.USER);
          result.users = users.filter((u) => u.roleId === item.id && (u.deletedAt === null || u.deletedAt === undefined));
        }
      }
    }
    return result;
  }
}
