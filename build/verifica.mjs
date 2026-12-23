// Rilegge il pacchetto e lo convalida con le classi di Foundry e i modelli dati di wod5e installati.
import { createRequire } from "node:module"; import { pathToFileURL } from "node:url"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import assert from "node:assert";
const APP = process.env.FOUNDRY_INSTALL ?? path.join(process.env.LOCALAPPDATA, "Programs/Foundry Virtual Tabletop/resources/app");
const SIS = path.join(process.env.LOCALAPPDATA, "FoundryVTT/Data/systems/wod5e"), QUI = import.meta.dirname;
const imp = f => import(pathToFileURL(f).href);
const { ClassicLevel } = createRequire(path.join(APP, "package.json"))("classic-level");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sf-")); fs.cpSync(path.join(QUI, "../packs/avventura"), tmp, { recursive: true });
const db = new ClassicLevel(tmp, { valueEncoding: "json" }); const voci = await db.iterator().all(); await db.close(); fs.rmSync(tmp, { recursive: true });
assert.equal(voci.length, 1); const [chiave, dati] = voci[0]; assert.equal(chiave, `!adventures!${dati._id}`);

globalThis.foundry = await imp(path.join(APP, "common/server.mjs"));
globalThis.CONST = foundry.CONST;
globalThis.CONFIG = new Proxy({}, { get: (o, k) => (typeof k === "string" ? o[k] ??= {} : undefined) }); const tipi = JSON.parse(fs.readFileSync(path.join(SIS, "system.json"), "utf8")).documentTypes;
globalThis.game = { system: { id: "wod5e" }, release: { generation: 14 }, model: new Proxy({}, { get: (o, k) => o[k] ??= { base: {}, ...(k === "Folder" ? Object.fromEntries(foundry.CONST.FOLDER_DOCUMENT_TYPES.map(t => [t, {}])) : {}), ...(k === "JournalEntryPage" ? { text: {} } : {}), ...(k === "TableResult" ? { text: {}, document: {} } : {}), ...Object.fromEntries(Object.keys(tipi[k] ?? {}).map(t => [t, {}])) } }) };
globalThis.WOD5E = { Attributes: { getList: () => ({}) }, Skills: { getList: () => ({}) } };
const leggi = f => fs.readFileSync(path.join(SIS, "system", f), "utf8");
const defs = { Actor: leggi("api/def/actortypes.js"), Item: leggi("api/def/itemtypes.js") };
const modello = async (doc, tipo) => { const classe = new RegExp(`static ${tipo} = \\{[\\s\\S]*?sheetModel: (\\w+)`).exec(defs[doc])?.[1]; assert(classe, `${doc} ${tipo}`);
  const da = new RegExp(`import \\{[^}]*\\b${classe}\\b[^}]*\\} from '([^']+)'`).exec(defs[doc])[1]; return (await imp(path.join(SIS, "system/api/def", da)))[classe]; };
const M = { Actor: {}, Item: {} };
for (const a of dati.actors) { M.Actor[a.type] ??= await modello("Actor", a.type); for (const i of a.items) M.Item[i.type] ??= await modello("Item", i.type); }
for (const i of dati.items) M.Item[i.type] ??= await modello("Item", i.type);
// Le chiavi di tratti e Discipline sono oggetti liberi: lo schema non segnala un nome sbagliato, quindi si confrontano con le definizioni.
const chiavi = f => new Set([...leggi(`api/def/${f}.js`).matchAll(/static (\w+) = \{/g)].map(m => m[1]));
const K = { attributes: chiavi("attributes"), skills: chiavi("skills"), disciplines: chiavi("disciplines") };
const testo = JSON.stringify(dati); for (const [, g, k] of testo.matchAll(/"(attributes|skills|disciplines)\.(\w+)"/g)) assert(K[g].has(k), `${g}.${k} non esiste in wod5e`);
// Il sistema ignora in silenzio un percorso sbagliato e tira 0 dadi.
for (const [, v] of testo.matchAll(/"path":"([^"]*)"/g)) { const [g, k, ...x] = v.split("."), def = K[g === "exceptionaldicepools" ? "skills" : g]; assert(!x.length && def?.has(k), `percorso di riserva non valido: ${v}`); }
for (const a of dati.actors) for (const g in K) for (const k in a.system[g] ?? {}) assert(K[g].has(k), `${a.name}: ${g}.${k} non esiste in wod5e`);
new foundry.documents.BaseAdventure(structuredClone(dati), { strict: true });
const persi = new Map(), nota = k => persi.set(k, (persi.get(k) ?? 0) + 1);
const confronta = (a, b, p) => { if (a && typeof a === "object" && !Array.isArray(a)) for (const k in a) { if (b == null || typeof b !== "object" || !(k in b)) nota(`${p}.${k}: campo sconosciuto`); else confronta(a[k], b[k], `${p}.${k}`); }
  else if (JSON.stringify(a) !== JSON.stringify(b)) nota(`${p}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`.slice(0, 160)); };
const prova = (doc, d) => { const C = M[doc][d.type]; assert(C, `${doc} ${d.type}`); const m = new C(structuredClone(d.system), { strict: true }); confronta(d.system, m.toObject(), `${doc}.${d.type}`); };
let n = 0; for (const a of dati.actors) { prova("Actor", a); n++; for (const i of a.items) { prova("Item", i); n++; } } for (const i of dati.items) { prova("Item", i); n++; }
const V = { journal: "BaseJournalEntry", actors: "BaseActor", items: "BaseItem", tables: "BaseRollTable", folders: "BaseFolder" };
const FIGLI = ["items", "pages", "results", "effects"];
for (const [k, c] of Object.entries(V)) for (const d of dati[k] ?? []) { const o = new foundry.documents[c](structuredClone(d), { strict: true }).toObject(); n++;
  confronta(Object.fromEntries(Object.entries(d).filter(([x]) => x !== "system" && !FIGLI.includes(x))), o, c);
  for (const f of FIGLI) for (const x of d[f] ?? []) { const { system, ...resto } = x; confronta(resto, o[f].find(y => y._id === x._id), `${c}.${f}`); } }
console.log(`${n} documenti convalidati con Foundry e wod5e`); for (const [k, v] of persi) console.log(`  ${v}x ${k}`);
