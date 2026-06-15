const fs = require("fs");
const path = require("path");

const moduleName = process.argv[2];

if (!moduleName) {
  console.error("Error: Please specify the module name. e.g. node scripts/generate-module.js departments");
  process.exit(1);
}

const targetName = moduleName.toLowerCase();
const capitalName = targetName.charAt(0).toUpperCase() + targetName.slice(1);
const singularName = capitalName.endsWith("s") ? capitalName.slice(0, -1) : capitalName;

const targetDir = path.join(__dirname, `../src/modules/${targetName}`);

if (fs.existsSync(targetDir)) {
  console.error(`Error: Module ${targetName} already exists at ${targetDir}`);
  process.exit(1);
}

// Ensure directory exists
fs.mkdirSync(targetDir, { recursive: true });

// 1. Generate Config file
const configContent = `import { RegistryModule } from "../../core/module-registry";

export const ${targetName}Module: RegistryModule = {
  key: "${targetName}",
  title: "${capitalName}",
  icon: "Layers",
  permissions: {
    actions: ["view", "create", "edit", "delete", "export"],
  },
  reports: true,
  menu: true,
  route: "/admin/${targetName}",
  schema: "${singularName}",
  columns: [
    { key: "name", label: "Name", type: "text", sortable: true, filterable: true },
    { key: "status", label: "Status", type: "badge" },
    { key: "createdAt", label: "Created At", type: "date" },
  ],
  fields: [
    {
      name: "name",
      label: "${singularName} Name",
      type: "text",
      placeholder: "Enter ${targetName} name",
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

export default ${targetName}Module;
`;

fs.writeFileSync(path.join(targetDir, "config.ts"), configContent);

console.log(`\n\x1b[32m✔ Successfully created module ${targetName} at ${targetDir}\x1b[0m`);
console.log(`\nTo register this module:`);
console.log(`1. Open src/core/module-registry/index.ts`);
console.log(`2. Import the new config:`);
console.log(`   import { ${targetName}Module } from "../modules/${targetName}/config";`);
console.log(`3. Add it to the moduleRegistry array:`);
console.log(`   const moduleRegistry = [ ..., ${targetName}Module ]`);
console.log(`\nThe Dynamic Table and Dynamic Form engines will now automatically support /admin/${targetName}!\n`);
