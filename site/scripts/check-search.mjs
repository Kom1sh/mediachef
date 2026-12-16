// Run after astro build. Exercise the same Pages worker shipped in dist.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../dist/_worker.js";

const origin = "https://mediachef.app";
const mirror = "https://mediachef.pages.dev";
const preview = "https://example.mediachef.pages.dev";
const query = "?utm_source=chatgpt.com&ref=a%2Bb&ref=2";
const get = (base, path, headers={}, method="GET") => worker.fetch(
  new Request(base+path,{headers:{"user-agent":"MediaChef check", ...headers},method}), {
    ASSETS:{fetch:async r=>new Response(r.method==="HEAD"?null:"OK",{headers:{"Content-Type":"text/html"}})}
  },{}
);
const asset = path => readFile(new URL("../dist"+path,import.meta.url),"utf8");
const xml=await asset("/sitemap.xml");
const nodes=[...xml.matchAll(/<url>([\s\S]+?)<\/url>/g)].map(m=>m[1]);
const urls=new Set(nodes.map(n=>n.match(/<loc>(.*?)<\/loc>/)[1]));
assert.equal(urls.size,90);
assert(!urls.has(origin+"/"));
for (const node of nodes) {
  const url=node.match(/<loc>(.*?)<\/loc>/)[1];
  const path=new URL(url).pathname;
  const html=await asset(path+"index.html");
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1,url);
  assert(!html.includes('name="robots" content="noindex'),url);
  for (const [,src] of html.matchAll(/(?:srcset|src)="(\/_astro\/[^"]+?\.(?:jpg|png))"/g)) {
    assert((await readFile(new URL("../dist"+src, import.meta.url))).length>0,src);
  }
  assert.equal((html.match(/<link rel="canonical"/g)||[]).length,1,url);
  assert(html.includes('rel="canonical" href="'+url+'"'),url);
  const links=doc=>Object.fromEntries([...doc.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m=>[m[1],m[2]]));
  const map=links(node);
  assert.equal(Object.keys(map).length,11,url);
  assert.equal(map["x-default"],map.en,url);
  assert.deepEqual(links(html.split("</head>")[0]),map,url);
  for(const u of Object.values(map))assert(urls.has(u),u);
  const md=await asset(path+"index.md");
  assert(md.length>100,path);
  for(const base of [origin,preview]){
    assert.equal((await get(base,path,{"accept-language":"fr"})).status,200,path);
    for(const [suffix,headers] of [["index.md",{}],["",{"accept":"text/markdown"}]]){
      const res=await get(base,path+suffix,headers);
      assert.equal(res.headers.get("link"),"<"+url+'>; rel="canonical"',path);
    }
  }
  const redirect=await get(mirror,path+query);
  assert.equal(redirect.status,301);
  assert.equal(redirect.headers.get("location"),url+query);
}
for (const base of [origin,mirror,preview]) {
  const final=base===preview?preview:origin;
  for (const language of ["en","de","ru","es","ar","zh","it","pl","pt","fr",""]) {
    for(const path of ["/","/index.md"])for(const method of ["GET","HEAD"]){
      const target=await get(base,path+query,{"accept-language":language},method);
      assert.equal(target.status,301);
      assert.equal(target.headers.get("location"),final+"/en"+path+query);
      assert(!target.headers.get("vary")?.includes("language"));
      if(method==="HEAD")assert.equal(await target.text(),"");
    }
  }
}
for(const p of ["/robots.txt","/llms.txt","/sitemap.xml","/en/index.md","//example.com/test"]){
  const res=await get(mirror,p+query);
  assert.equal(res.headers.get("location"),origin+p+query);
}
const feedback=await get(origin,"/feedback/?lang=ru&v=1.0.1");
assert.equal(feedback.status,302);
assert.equal(feedback.headers.get("location"),origin+"/ru/obratnaya-svyaz/?v=1.0.1");
console.log("Passed: 90 canonicals and multilingual HTML/sitemap clusters, Markdown, root and mirror redirects, previews, feedback.");

