import assert from "node:assert/strict";
import { test } from "node:test";
import { withPhoto } from "./photo-body";

test("a new photo travels beside the same JSON, one already stored does not", () => {
  const data = { name: "Test", published: false };
  assert.equal(withPhoto(data, null), data);
  assert.equal(withPhoto(data, { kind: "existing", url: "/uploads/team/one.webp" }), data);

  const body = withPhoto(data, { kind: "new", file: new File(["x"], "one.webp"), previewUrl: "blob:one" });
  assert.ok(body instanceof FormData);
  assert.equal(body.get("data"), '{"name":"Test","published":false}');
  assert.ok(body.get("photo") instanceof File);
});
