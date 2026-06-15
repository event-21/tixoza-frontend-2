import { RegistryModule } from "../../core/module-registry";

export const departmentsModule: RegistryModule = {
  key: "departments",
  title: "Departments",
  icon: "Layers",
  permissions: {
    actions: ["view", "create", "edit", "delete", "export"],
  },
  reports: true,
  menu: true,
  route: "/admin/departments",
  schema: "Department",
  columns: [
    { key: "name", label: "Name", type: "text", sortable: true, filterable: true },
    { key: "status", label: "Status", type: "badge" },
    { key: "createdAt", label: "Created At", type: "date" },
  ],
  fields: [
    {
      name: "name",
      label: "Department Name",
      type: "text",
      placeholder: "Enter departments name",
      required: true,
    },
    {
      name: "status",
      label: "Active Status",
      type: "select",
      defaultValue: "active",
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
      required: true,
    },
  ],
};

export default departmentsModule;
