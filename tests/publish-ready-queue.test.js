import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publishReadyAssessment } from "../src/publish-ready.js";

const body = Array.from({length:300},(_,i)=>"واژه"+i).join(" ");
test("zero-word and no-article items are never publish-ready", () => {
  assert.equal(publishReadyAssessment(null).ready, false);
  const r = publishReadyAssessment({id:"a1",status:"editing",title:"خبر",body:"",image_url:"/x.jpg"});
  assert.equal(r.ready, false);
  assert.ok(r.reasons.some(x=>x.includes("حداقل")));
});
test("complete text with photo and legal angle is ready; missing photo/legal is not", () => {
  assert.equal(publishReadyAssessment({id:"a1",status:"approved",title:"خبر حقوقی",body,image_url:"/x.jpg"}).ready, true);
  assert.equal(publishReadyAssessment({id:"a1",status:"approved",title:"خبر حقوقی",body,image_url:""}).ready, false);
  assert.equal(publishReadyAssessment({id:"a1",status:"approved",title:"خبر حقوقی",body,image_url:"/x.jpg"},{legalBlock:"نگاه حقوقی کامل نیست"}).ready, false);
  assert.equal(publishReadyAssessment({id:"a1",status:"approved",title:"خبر حقوقی",body,image_url:"/x.jpg"},{queueReason:"نیازمند ویرایش تحلیل"}).ready, false);
});
test("awaiting queue panel and dashboard count use publish-ready only", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.ok(panel.includes("if(!a||!a.id)return false;"));
  assert.ok(panel.includes("return a.publish_ready===true;"));
  assert.ok(index.includes("awaitingReadyCount"));
  assert.ok(index.includes("publishReadyAssessment(row"));
});
