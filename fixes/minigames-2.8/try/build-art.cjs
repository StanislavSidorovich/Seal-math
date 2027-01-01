// Draft drawings (../src/art/*.svg) -> js/mini-round-art.js. Run after editing one.
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "../src/art"), out = path.join(__dirname, "js/mini-round-art.js");
const text = `// Written by build-art.cjs from ../src/art/. Put on the page through freshIds().\nconst MINI_ROUND_ART = {\n${fs.readdirSync(dir).sort().map(f =>
  `  ${JSON.stringify(f.replace(".svg", ""))}: ${JSON.stringify(fs.readFileSync(path.join(dir, f), "utf8").replace(/\s*\r?\n\s*/g, " ").trim())},`).join("\n")}\n};\n`;
if (require.main === module) fs.writeFileSync(out, text);
module.exports = { text, out };
