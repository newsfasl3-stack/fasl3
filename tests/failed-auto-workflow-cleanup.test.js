import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const workflows=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");

test("bulk cleanup is manager-only and targets only failed automatic workflows",()=>{
 const route=workflows.slice(workflows.indexOf('/api/publication-workflows/failed-automatic'),workflows.indexOf('if(path==="/api/publication-workflows"&&method==="POST")'));
 assert.ok(route.includes('method==="DELETE"'));
 assert.ok(route.includes("if(!manager(actor))"));
 assert.ok(route.includes("mode='automatic' AND status='failed'"));
 assert.ok(route.includes("'published','corrected','archived'"));
 assert.ok(route.includes("deleted:Number(result.meta?.changes||0)"));
});

test("automatic workflow panel exposes cleanup only to managers and confirms before deletion",()=>{
 const view=panel.slice(panel.indexOf("function automaticWorkflowView(box)"),panel.indexOf("function workflowModeView"));
 assert.ok(view.includes('has(["admin","media_manager","chief_editor"])'));
 assert.ok(view.includes("پاک‌سازی گردش‌های ناموفق"));
 assert.ok(view.includes('api("/api/publication-workflows/failed-automatic","DELETE",{})'));
 assert.ok(view.includes("if(!confirm("));
});
