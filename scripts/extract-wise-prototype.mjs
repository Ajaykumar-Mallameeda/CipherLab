import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const sourcePath = path.resolve("template-03-Wise-Unified.html");
const outDir = path.resolve("apps/web/public/wise-prototype");
fs.mkdirSync(outDir, { recursive: true });

const raw = fs.readFileSync(sourcePath);
const sha = crypto.createHash("sha256").update(raw).digest("hex");
if (
  raw.length !== 313787 ||
  sha !== "83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7"
) {
  throw new Error(
    `Prototype integrity mismatch: bytes=${raw.length} sha256=${sha}`,
  );
}

const html = raw.toString("utf8");
const lines = html.split(/\r?\n/);

const styleStart = lines.findIndex((l) => l.trim() === "<style>");
const styleEnd = lines.findIndex((l) => l.trim() === "</style>");
const bodyStart = lines.findIndex((l) => l.includes("<body"));
const scriptStart = lines.findIndex((l) => l.trim() === "<script>");
const scriptEnd = lines.findIndex((l) => l.trim() === "</script>");

// 1. Exact original CSS (replace inline base64 font-face with self-hosted /fonts/*.woff2)
const selfHostedFonts = `@font-face{font-family:'Inter';font-style:normal;font-weight:400 900;font-display:swap;src:url('/fonts/inter.woff2') format('woff2');}
@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400 700;font-display:swap;src:url('/fonts/jetbrains-mono.woff2') format('woff2');}
`;
const originalCss = lines
  .slice(styleStart + 1, styleEnd)
  .filter((l) => !l.includes("data:font/woff2;base64"))
  .join("\n");

const extraCss = `
/* Native host integration controls styled with original Wise tokens */
body[data-sandbox-theme="wise"] main#main{max-width:none!important;padding:0!important;width:auto!important}
.u-auth-link{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:6px 12px;border:1px solid var(--border);border-radius:var(--pill);background:transparent;color:var(--ink);font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap}
.u-auth-link:hover{background:var(--surface)}
button.u-auth-signout{min-height:34px;padding:6px 12px;border:1px solid var(--border);border-radius:var(--pill);background:transparent;color:var(--ink);font-size:13px;font-weight:600;white-space:nowrap}
button.u-auth-signout:hover{background:var(--surface)}
#unified-nav .nav-subnode{margin:2px 0 6px 14px;padding-left:10px;border-left:1px solid var(--border)}
#unified-nav .nav-sub-summary{font-size:11.5px;font-weight:700;color:var(--body);padding:4px 8px;cursor:pointer}
#unified-nav .nav-sub-items button[data-view]{min-height:31px;padding:4px 8px;font-size:12.5px}
#unified-nav summary.nav-lp-summary{display:flex;align-items:center;gap:9px;min-height:35px;padding:6px 9px;border-radius:10px;font-size:13px;font-weight:600;color:var(--ink);cursor:pointer;list-style:none}
#unified-nav summary.nav-lp-summary::-webkit-details-marker{display:none}
#unified-nav summary.nav-lp-summary:hover{background:var(--primary-pale);color:var(--deep)}
body.compact #unified-nav .nav-subnode{display:none}
`;

fs.writeFileSync(
  path.join(outDir, "wise-prototype.css"),
  selfHostedFonts + "\n" + originalCss + "\n" + extraCss,
  "utf8",
);

// 2. Exact original body HTML
let bodyHtml = lines.slice(bodyStart + 1, scriptStart).join("\n");
bodyHtml = bodyHtml.replace(
  "Root ? intermediate ? Bob",
  "Root → intermediate → Bob",
);
bodyHtml = bodyHtml.replace(
  '<div class="mode" title="No physical hardware connected" id="mode"><span>Virtual lab</span></div><a class="u-auth-link" href="/dashboard" id="u-main-dashboard">Domains</a><button class="u-auth-signout" id="u-sign-out" type="button">Sign out</button></div>',
  '<div class="mode" title="No physical hardware connected" id="mode"><span>Virtual lab</span></div><a class="u-auth-link" href="/workspace/cryptography/teach" id="u-visual-teaching" style="background:#9fe870;color:#0e0f0c;border-color:transparent">Visual Learning</a><a class="u-auth-link" href="/dashboard" id="u-main-dashboard">Domains</a><button class="u-auth-signout" id="u-sign-out" type="button">Sign out</button></div>',
);

fs.writeFileSync(path.join(outDir, "wise-body.html"), bodyHtml, "utf8");

// 3. Exact original JS wrapped in mountable controller with per-user storageKey & clean teardown
let scriptJs = lines.slice(scriptStart + 1, scriptEnd).join("\n");
scriptJs = scriptJs.replace(
  "const storageKey='cipherlab-wise-unified-v1';",
  "const storageKey=(options&&options.storageKey)||'cipherlab-wise-unified-v1';",
);
scriptJs = scriptJs.replace(
  "navigate('entry');\ndocument.activeElement?.blur();",
  `const __initialScreen=(options&&options.initialScreen)||'home';
navigate(__initialScreen);
if(options&&typeof options.initialLesson==='number'){go(options.initialLesson);}
document.activeElement?.blur();`,
);

// Strict P1-F domain isolation: hide unrelated Hardware Lab link from Cryptography sidebar
// while keeping the underlying #hardware DOM section and adapter boundary intact.
scriptJs = scriptJs.replace(
  "const resources=[['glossary','Glossary','A'],['documentation','Documentation','?'],['hardware','Hardware Lab','▣'],['settings','Settings','⚙']];",
  "const resources=[['glossary','Glossary','A'],['documentation','Documentation','?'],['settings','Settings','⚙']];",
);

// Move Cryptography path (RSA, PKI) under Learning Paths as a nested subnode
scriptJs = scriptJs.replace(
  "$('u-nav-groups').innerHTML=group('Workspace',workspace)+group('Cryptography',modules,`<details><summary>Planned modules</summary>${['AES','Hashing','Digital signatures','ECC','Post-quantum cryptography'].map(n=>`<p class=\"nav-planned\">${n} · Planned</p>`).join('')}</details>`)+group('Resources',resources);",
  "const cryptoSubnode=`<div class=\"nav-subnode\"><details open><summary class=\"nav-sub-summary\">Cryptography</summary><div class=\"nav-sub-items\">${modules.map(([id,label,glyph])=>`<button data-view=\"${id}\" title=\"${label}\" aria-label=\"${label}\"><span class=\"nav-icon\" aria-hidden=\"true\">${glyph}</span><span class=\"nav-label\">${label}</span></button>`).join('')}<details><summary class=\"nav-sub-summary\">Planned modules</summary>${['AES','Hashing','Digital signatures','ECC','Post-quantum cryptography'].map(n=>`<p class=\"nav-planned\">${n} · Planned</p>`).join('')}</details></div></details></div>`;\nconst workspaceHtml=`<details open><summary>Workspace</summary><div>${workspace.map(([id,label,glyph])=>id==='lab'?`<details open class=\"nav-lp\"><summary class=\"nav-lp-summary\" title=\"${label}\"><span class=\"nav-icon\" aria-hidden=\"true\">${glyph}</span><span class=\"nav-label\">${label}</span></summary>${cryptoSubnode}</details>`:`<button data-view=\"${id}\" title=\"${label}\" aria-label=\"${label}\"><span class=\"nav-icon\" aria-hidden=\"true\">${glyph}</span><span class=\"nav-label\">${label}</span></button>`).join('')}</div></details>`;\n$('u-nav-groups').innerHTML=workspaceHtml+group('Resources',resources);",
);
// Hook navigate to optionally notify host of route changes (keeps URL bar in sync and lets host own 'lab')
scriptJs = scriptJs.replace(
  "function navigate(screen) {",
  "function navigate(screen) { if(options&&typeof options.onNavigate==='function'&&options.onNavigate(screen)===true){return;}",
);

// Hook progress to notify host so backend DB stays synced
scriptJs = scriptJs.replace(
  "function progress(){if(state.answers.size===questions.length)state.done.add(\"assessment\");",
  "function progress(){if(options&&typeof options.onProgress==='function'){options.onProgress([...state.done]);}if(state.answers.size===questions.length)state.done.add(\"assessment\");",
);

// Track document/window listeners for clean unmount
const wrappedJs = `(function(){
window.__mountWisePrototype = function(options) {
  const __cleanups = [];
  const __origDocAdd = document.addEventListener.bind(document);
  const __origWinAdd = window.addEventListener.bind(window);
  const __trackDoc = function(type, fn, opts) { __origDocAdd(type, fn, opts); __cleanups.push(() => document.removeEventListener(type, fn, opts)); };
  const __trackWin = function(type, fn, opts) { __origWinAdd(type, fn, opts); __cleanups.push(() => window.removeEventListener(type, fn, opts)); };
  const __docProxy = new Proxy(document, {
    get(target, prop) {
      if (prop === 'addEventListener') return __trackDoc;
      const val = target[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });
  const __winProxy = new Proxy(window, {
    get(target, prop) {
      if (prop === 'addEventListener') return __trackWin;
      const val = target[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });
  const __run = function(document, window) {
${scriptJs}
  };
  __run(__docProxy, __winProxy);
  return function cleanup() {
    while (__cleanups.length) {
      try { __cleanups.pop()(); } catch (_) {}
    }
  };
};
})();
`;

fs.writeFileSync(path.join(outDir, "wise-runtime.js"), wrappedJs, "utf8");
console.log("Extracted Wise Unified prototype successfully:", {
  cssBytes: fs.statSync(path.join(outDir, "wise-prototype.css")).size,
  bodyBytes: fs.statSync(path.join(outDir, "wise-body.html")).size,
  runtimeBytes: fs.statSync(path.join(outDir, "wise-runtime.js")).size,
  sha256: sha,
});
