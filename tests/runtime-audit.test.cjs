const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { deflateRawSync } = require("node:zlib");
const source = fs.readFileSync(require("node:path").join(__dirname, "../main.js"), "utf8");
function runtime(extra = {}) {
  class TFile {}
  const notices = [];
  const obsidian = { Plugin: class {}, MarkdownRenderChild: class {}, PluginSettingTab: class {}, ItemView: class {}, TFile,
    Notice: class { constructor(message) { notices.push(message); } }, ...(extra.obsidian || {}) };
  const ctx = { module: { exports: {} }, require: () => obsidian, console: { warn(){}, error(){}, log(){} }, setTimeout, clearTimeout,
    window: { setTimeout, clearTimeout, requestAnimationFrame: fn => fn() }, Blob, Response, DecompressionStream, TextDecoder, ...extra };
  vm.runInNewContext(source + "\n;globalThis.api={ BIBLE_BOOKS, BibleIndex, BibleIndexManager, NoteSyncService, IndiceNightsPlugin, extractReferences, synchronizeMiniIndex, vttParaParagrafos, epubReadZip, citationCandidates, openCitationTarget, indiceNightsClearReturn, indiceNightsRefreshBackButton };", ctx);
  return { ...ctx.api, TFile, notices };
}
const list = value => JSON.parse(JSON.stringify(value));
function fakeVault(rt, notes) {
  let reads = 0;
  const files = notes.map(([path, text]) => Object.assign(new rt.TFile(), { path, basename: path.split("/").pop().replace(/\.md$/, ""), extension: "md", text, stat: {mtime:1, size:text.length} }));
  const vault = { getMarkdownFiles: () => files, getAbstractFileByPath: path => files.find(f => f.path === path),
    cachedRead: async f => { reads++; if (f.fail) throw Error("unavailable"); return f.text; }, read: async f => f.text,
    process: async (f, fn) => { f.text = fn(f.text); return f.text; } };
  const app = { vault, metadataCache: { getFileCache: f => ({frontmatter:f.properties || {}}) }, fileManager:{processFrontMatter:async(f, fn)=>fn(f.properties ||= {})} };
  return {app,files, reads:()=>reads};
}
test("references: all 66 books still present; aliases and single chapter dedupe", () => {
  const r = runtime();
  assert.equal(r.BIBLE_BOOKS.length,66);
  const refs = list(r.extractReferences(["João 3:16", "Joao 3:16", "Judas 5", "Judas 1:5", "Gênesis 1:1", "Apocalipse 22:21"]));
  assert.equal(refs.length, 4);
  assert.deepEqual(refs.map(x=>x.book), ["Gênesis", "João", "Judas", "Apocalipse"]);
  assert.equal(r.extractReferences("João 0:0").length, 0);
});
test("mini index is idempotent and contains paragraph markers", () => {
  const r = runtime();
  const input = "---\nid_origem: abc\n---\n\n# Teste\n\nUm parágrafo com João 3:16.\n\nOutro com Salmos 1:2.\n";
  const a = r.synchronizeMiniIndex(input);
  const b = r.synchronizeMiniIndex(a.content);
  assert.equal(a.content,b.content);
  assert.equal(a.references.length,2);
  assert.equal(r.citationCandidates(a.content).candidates.length,2);
});
test("search scope, failures, accent normalization, excludes generated callout and supports cache invalidation", async () => {
  const r=runtime(), {app,files,reads}=fakeVault(r,[["Discursos/A.md","Paz e esperança."],["Discursos/B.md","Paz, esperança."],["Livros/C.md","Paz e esperança."],["Discursos/D.md","> [!bible-index] Teste\n> paz esperança\n\nOutro conteúdo."]]);
  files[1].fail=true;
  const idx=new r.BibleIndex(app,{folder:"Discursos",property:"textos"});
  assert.deepEqual(list(await idx.searchNoteContents("PAZ ESPERANCA")).map(x=>x.title),["A"]);
  const count=reads();
  await idx.searchNoteContents("paz");
  assert.equal(reads()-count,1); // only failed read retried
  files[0].text="Nada"; files[0].stat.mtime++;
  idx.updateFile(files[0]);
  assert.equal((await idx.searchNoteContents("paz")).length,0);
});
test("search cancellation avoids scanning later batches", async()=>{
  const r=runtime(), {app,reads}=fakeVault(r,Array.from({length:40},(_,i)=>["Discursos/"+i+".md","texto"]));
  const idx=new r.BibleIndex(app,{folder:"Discursos",property:"textos"});
  assert.equal((await idx.searchNoteContents("texto",500,()=>reads()>=12)).length,0);
  assert.ok(reads()<=12);
});
test("search cache bounded and snippet retains late match", async()=>{
  const r=runtime(), {app}=fakeVault(r,Array.from({length:110},(_,i)=>["Discursos/"+i+".md","a".repeat(800)+" esperança"]));
  const idx=new r.BibleIndex(app,{folder:"Discursos",property:"textos"});
  const result=await idx.searchNoteContents("esperança");
  assert.equal(result.length,110);
  assert.ok(result.every(x=>x.sentence.includes("esperança") && x.sentence.length<=360));
  assert.ok(idx.contentCache.size<=96);
});
test("VTT excludes header, identifiers, comments and inline timestamps",()=>{
  const r=runtime();
  const vtt="WEBVTT\nKind: captions\nLanguage: pt\n\nNOTE hidden\nNOT A CUE\n\nabc-01\n00:00:01.000 --> 00:00:02.000\nOlá <00:00:01.200>mundo.\n\n2\n00:00:02.000 --> 00:00:03.000\nComo vai?";
  assert.deepEqual(list(r.vttParaParagrafos(vtt)),["Olá mundo. Como vai?"]);
});
test("atomic note sync uses current vault text, not stale read",async()=>{
  const r=runtime(), {app,files}=fakeVault(r,[["Discursos/A.md","João 3:16."]]);
  app.vault.process=async(f,fn)=>{f.text+="\n\nEdição nova Salmos 1:2.";f.text=fn(f.text);return f.text;};
  const sync=new r.NoteSyncService(app);
  assert.equal(await sync.syncFile(files[0]),true);
  assert.match(files[0].text,/Edição nova/);
  assert.equal(files[0].properties.textos.length,2);
  sync.unload();
});
function zip(name,text,{method=0,declared,corrupt=false}={}){
  const n=Buffer.from(name), data=Buffer.from(text), packed=method===8?deflateRawSync(data):data, local=Buffer.alloc(30), central=Buffer.alloc(46), end=Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50);local.writeUInt16LE(method,8);local.writeUInt16LE(n.length,26);
  central.writeUInt32LE(0x02014b50);central.writeUInt16LE(method,10);central.writeUInt32LE(packed.length,20);central.writeUInt32LE(declared??data.length,24);central.writeUInt16LE(n.length,28);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length+n.length,12);end.writeUInt32LE(corrupt?0xffffffff:local.length+n.length+packed.length,16);
  const b=Buffer.concat([local,n,packed,central,n,end]); return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
test("EPUB reads stored and deflated data and rejects malformed archives",async()=>{
  const r=runtime();
  for(const method of [0,8]){const a=await r.epubReadZip(zip("a.xhtml","Olá",{method}));assert.equal(await a.readText("a.xhtml"),"Olá");}
  await assert.rejects(r.epubReadZip(zip("../a","x")),/inseguro/);
  await assert.rejects(r.epubReadZip(zip("a","x",{corrupt:true})),/limites/);
  await assert.rejects(r.epubReadZip(zip("a","x",{declared:17*1024*1024})),/limites/);
  const a=await r.epubReadZip(zip("a","text",{method:8,declared:1}));
  await assert.rejects(a.readText("a"),/tamanho declarado/);
});
test("updater pins download to one SHA and rolls back failed writes",async()=>{
  const sha="a".repeat(40), requests=[], writes=[], files=new Map([["main.js","old js"],["styles.css","old css"],["manifest.json","old manifest"]]);
  const data={"main.js":"IndiceNightsPlugin new","styles.css":".bri-root {}","manifest.json":JSON.stringify({id:"bible-reference-index",version:"0.9.34-beta.6",isDesktopOnly:false})};
  const r=runtime({obsidian:{requestUrl:async({url})=>{requests.push(url);return url.includes("/commits/")?{json:{sha}}:{status:200,text:data[url.split("/").pop()]};}}});
  const plugin=new r.IndiceNightsPlugin();plugin.manifest={id:"bible-reference-index",version:"0.9.34-beta.5"};
  let fail=true;
  plugin.app={vault:{configDir:".obsidian",adapter:{read:async p=>files.get(p.split("/").pop()),write:async(p,value)=>{const name=p.split("/").pop();writes.push(name);files.set(name,value);if(name==="styles.css"&&fail){fail=false;throw Error("write failed");}}}}};
  await plugin.updateTestVersion();
  assert.equal(files.get("main.js"),"old js");assert.equal(files.get("styles.css"),"old css");assert.equal(files.get("manifest.json"),"old manifest");
  assert.ok(requests.slice(1).every(u=>u.includes(sha)));
  assert.deepEqual(writes,["main.js","styles.css","styles.css","main.js"]);
  assert.equal(plugin.updatingTestVersion,false);
});
test("return button only appears for target, restores position and is removed", async()=>{
  let current="Discursos/Índice.md"; let button; let click; const scroll={scrollTop:77};
  const document={querySelector:s=>s===".indice-nights-back-to-index"?button||null:scroll,
    querySelectorAll:()=>button?[button]:[],createElement:()=>({setAttribute(){},addEventListener(_,fn){click=fn;},remove(){button=null;}}),
    body:{appendChild(el){button=el;}}};
  const r=runtime({document});
  const app={workspace:{getActiveFile:()=>({path:current}),openLinkText:async path=>{current=path;scroll.scrollTop=0;}}};
  await r.openCitationTarget(app,"Discursos/A.md",null,current);
  assert.ok(button);
  current="Discursos/B.md";r.indiceNightsRefreshBackButton(app);assert.equal(button,null);
  current="Discursos/A.md";r.indiceNightsRefreshBackButton(app);assert.ok(button);
  await click();assert.equal(current,"Discursos/Índice.md");assert.equal(scroll.scrollTop,77);assert.equal(button,null);
  r.indiceNightsClearReturn();
});
test("index rename and delete remove old path and references",()=>{
  const r=runtime(), {app,files}=fakeVault(r,[["Discursos/A.md","texto"]]);files[0].properties={textos:["João 3:16"]};
  const idx=new r.BibleIndex(app,{folder:"Discursos",property:"textos"});idx.ensureInitialized();
  assert.equal(idx.snapshot("João").references.length,1);
  files[0].path="Livros/A.md";idx.renameFile(files[0],"Discursos/A.md");
  assert.equal(idx.snapshot("João").references.length,0);
  files[0].path="Discursos/B.md";idx.updateFile(files[0]);assert.equal(idx.snapshot("João").references.length,1);
  idx.removePath(files[0].path);assert.equal(idx.snapshot("João").references.length,0);
});
