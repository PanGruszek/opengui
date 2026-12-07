import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LUAU_PATH = path.resolve(__dirname, "OpenGUI.luau");
const OUT_PATH = path.resolve(__dirname, "../dist/OpenGUI.rbxmx");

function escapeCdata(str: string): string {
  return str.replace(/]]>/g, "]]]]><![CDATA[>");
}

export function buildPluginRbxmx(source?: string): string {
  const luauSource = (source ?? fs.readFileSync(LUAU_PATH, "utf8")).replace(/^\uFEFF/, "");
  return [
    `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">`,
    `  <External>null</External>`,
    `  <External>nil</External>`,
    `  <Item class="Script" referent="RBXOPENGUI01">`,
    `    <Properties>`,
    `      <string name="Name">OpenGUI</string>`,
    `      <ProtectedString name="Source"><![CDATA[${escapeCdata(luauSource)}]]></ProtectedString>`,
    `    </Properties>`,
    `  </Item>`,
    `</roblox>`,
  ].join("\n");
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, buildPluginRbxmx(), "utf8");
  console.log(`Built Studio plugin: ${OUT_PATH}`);
}
