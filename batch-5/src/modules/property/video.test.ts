import test from "node:test";
import assert from "node:assert/strict";
import { parseVideoUrl } from "./video.ts";

test("video: empty → null; allowed hosts accepted", () => {
  assert.deepEqual(parseVideoUrl(""), { ok: true, value: null });
  assert.deepEqual(parseVideoUrl(undefined), { ok: true, value: null });
  assert.equal(parseVideoUrl("https://www.aparat.com/v/abc123").ok, true);
  assert.equal(parseVideoUrl("https://youtu.be/xyz").ok, true);
  const r = parseVideoUrl("https://vimeo.com/123#t=1");
  assert.equal(r.ok && r.value, "https://vimeo.com/123");
});
test("video: rejects non-https, credentials, port, other hosts, lookalikes, junk", () => {
  for (const v of ["http://youtu.be/x", "https://evil.com/v", "https://youtube.com.evil.com/x", "https://u:p@youtu.be/x", "https://youtu.be:8443/x", "javascript:alert(1)", "not a url", "https://youtu.be/", 5, "https://youtu.be/" + "a".repeat(400)]) {
    assert.equal(parseVideoUrl(v).ok, false, String(v).slice(0, 40));
  }
});
