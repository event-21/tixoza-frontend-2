import { IconType } from "../../design-system/icons";
import { SCHEMA_NAMES } from "../../server/database/schema-names";

export interface FormFieldConfig {
  name: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "email"
    | "password"
    | "number"
    | "phone"
    | "date"
    | "time"
    | "datetime"
    | "select"
    | "multiselect"
    | "async-select"
    | "searchable-select"
    | "radio"
    | "checkbox"
    | "toggle"
    | "otp"
    | "tags"
    | "file"
    | "image"
    | "richtext"
    | "rating";
  placeholder?: string;
  required?: boolean;
  defaultValue?: any;
  options?: Array<{ label: string; value: string }>;
  apiEndpoint?: string; // for async / api driven options
  dependsOn?: string;    // field dependencies for conditional logic
  dependsValue?: any;   // value of dependsOn that reveals this field
  step?: number;        // step index for multi-step layouts
}

export interface TableColumnConfig {
  key: string;
  label: string;
  type: "text" | "number" | "badge" | "date" | "rating" | "avatar";
  sortable?: boolean;
  filterable?: boolean;
}

export interface RegistryModule {
  key: string;
  title: string;
  icon: IconType;
  permissions: {
    actions: ("view" | "create" | "edit" | "delete" | "export" | "import" | "approve" | "assign")[];
  };
  reports: boolean;
  menu: boolean;
  route: string;
  schema: string; // matches DB model name
  fields: FormFieldConfig[];
  columns: TableColumnConfig[];
}

export const moduleRegistry: RegistryModule[] = [
  {
    key: "users",
    title: "Users",
    icon: "Users",
    permissions: {
      actions: ["view", "create", "edit", "delete", "export"],
    },
    reports: true,
    menu: true,
    route: "/admin/users",
    schema: SCHEMA_NAMES.USER,
    columns: [
      { key: "firstName", label: "First Name", type: "text", sortable: true, filterable: true },
      { key: "lastName", label: "Last Name", type: "text", sortable: true },
      { key: "email", label: "Email", type: "text", sortable: true, filterable: true },
      { key: "status", label: "Status", type: "badge" },
      { key: "createdAt", label: "Created At", type: "date", sortable: true },
    ],
    fields: [
      { name: "firstName", label: "First Name", type: "text", placeholder: "Enter first name", required: true },
      { name: "lastName", label: "Last Name", type: "text", placeholder: "Enter last name", required: true },
      { name: "email", label: "Email Address", type: "email", placeholder: "e.g. john@enterprise.com", required: true },
      { name: "password", label: "Account Password", type: "password", placeholder: "Min 6 characters", required: true },
      {
        name: "roleId",
        label: "User Role",
        type: "async-select",
        apiEndpoint: "/roles",
        placeholder: "Select security role",
        required: true,
      },
      {
        name: "status",
        label: "Account Status",
        type: "select",
        defaultValue: "active",
        options: [
          { label: "Active", value: "active" },
          { label: "Inactive", value: "inactive" },
          { label: "Suspended", value: "suspended" },
        ],
        required: true,
      },
    ],
  },
  {
    key: "roles",
    title: "Roles",
    icon: "Shield",
    permissions: {
      actions: ["view", "create", "edit", "delete", "assign"],
    },
    reports: false,
    menu: true,
    route: "/admin/roles",
    schema: SCHEMA_NAMES.ROLE,
    columns: [
      { key: "name", label: "Role Name", type: "text", sortable: true, filterable: true },
      { key: "description", label: "Description", type: "text" },
      { key: "createdAt", label: "Created At", type: "date" },
    ],
    fields: [
      { name: "name", label: "Role Name", type: "text", placeholder: "e.g. Manager", required: true },
      { name: "description", label: "Role Description", type: "textarea", placeholder: "Scope of this role" },
    ],
  },
  {
    key: "doctors",
    title: "Doctors",
    icon: "HeartPulse",
    permissions: {
      actions: ["view", "create", "edit", "delete", "export", "import", "approve"],
    },
    reports: true,
    menu: true,
    route: "/admin/doctors",
    schema: SCHEMA_NAMES.DOCTOR,
    columns: [
      { key: "name", label: "Doctor Name", type: "text", sortable: true, filterable: true },
      { key: "email", label: "Email Address", type: "text" },
      { key: "department", label: "Department", type: "badge", filterable: true },
      { key: "specialization", label: "Specialization", type: "text" },
      { key: "rating", label: "Rating", type: "rating", sortable: true },
      { key: "status", label: "Status", type: "badge" },
    ],
    fields: [
      { name: "name", label: "Doctor Name", type: "text", placeholder: "e.g. Dr. Jane Doe", required: true, step: 1 },
      { name: "email", label: "Email Address", type: "email", placeholder: "doctor@enterprise.com", required: true, step: 1 },
      { name: "phone", label: "Contact Phone", type: "phone", placeholder: "+1 (555) 000-0000", required: true, step: 1 },
      {
        name: "department",
        label: "Department",
        type: "select",
        options: [
          { label: "Cardiology", value: "Cardiology" },
          { label: "Neurology", value: "Neurology" },
          { label: "Pediatrics", value: "Pediatrics" },
          { label: "Orthopedics", value: "Orthopedics" },
          { label: "Oncology", value: "Oncology" },
        ],
        required: true,
        step: 2,
      },
      { name: "specialization", label: "Specialization Area", type: "text", placeholder: "e.g. Heart Specialist", required: true, step: 2 },
      { name: "rating", label: "Initial Rating Score", type: "rating", defaultValue: 5, step: 2 },
      {
        name: "status",
        label: "Active status",
        type: "toggle",
        defaultValue: true,
        step: 2,
      },
      { name: "bio", label: "Biography / Clinical Background", type: "textarea", placeholder: "Doctor CV details", step: 3 },
      { name: "avatar", label: "Profile Picture", type: "image", placeholder: "Upload avatar", step: 3 },
    ],
  },
  {
    key: "blogs",
    title: "CMS Blogs",
    icon: "BookOpen",
    permissions: {
      actions: ["view", "create", "edit", "delete"],
    },
    reports: false,
    menu: true,
    route: "/admin/blogs",
    schema: SCHEMA_NAMES.CONTENT,
    columns: [
      { key: "title", label: "Blog Title", type: "text", sortable: true, filterable: true },
      { key: "slug", label: "URL Slug", type: "text" },
      { key: "category", label: "Category", type: "badge", filterable: true },
      { key: "status", label: "Status", type: "badge" },
      { key: "createdAt", label: "Created At", type: "date" },
    ],
    fields: [
      { name: "title", label: "Blog Title", type: "text", placeholder: "Enter post title", required: true },
      { name: "slug", label: "URL Slug", type: "text", placeholder: "e.g. advanced-kidney-care", required: true },
      {
        name: "category",
        label: "Content Category",
        type: "select",
        defaultValue: "blog",
        options: [
          { label: "Blog Post", value: "blog" },
          { label: "FAQ Item", value: "faq" },
          { label: "Specialty Service", value: "service" },
          { label: "Standard Page Content", value: "page" },
        ],
        required: true,
      },
      {
        name: "status",
        label: "Publishing Status",
        type: "select",
        defaultValue: "draft",
        options: [
          { label: "Draft", value: "draft" },
          { label: "Published", value: "published" },
        ],
        required: true,
      },
      { name: "body", label: "Post Body (JSON content)", type: "textarea", placeholder: "Enter body text or stringified JSON layout content", required: true },
      { name: "metaTitle", label: "SEO Title Tag", type: "text", placeholder: "Google title tag" },
      { name: "metaDescription", label: "SEO Description", type: "textarea", placeholder: "Google short search summary" },
    ],
  },
];

export function getModuleConfig(key: string): RegistryModule | undefined {
  return moduleRegistry.find((m) => m.key === key);
}
export default moduleRegistry;
