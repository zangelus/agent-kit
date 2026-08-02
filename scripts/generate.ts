import { generateAdapters } from "./lib.js";
import { validateToolkit } from "./validate.js";

const count = await generateAdapters();
console.log(`Generated ${count} vendor agent files.`);
await validateToolkit();
