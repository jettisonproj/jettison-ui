import { assert, describe, it } from "vitest";

import { toLabelValue } from "src/utils/resourceUtil.ts";

describe("toLabelValue", () => {
  it("substitutes invalid characters in a repo url", () => {
    assert.strictEqual(
      toLabelValue(
        "https://github.com/jettisonproj/rollouts-demo-argo-configs.git",
      ),
      "https-github.com-jettisonproj-rollouts-demo-argo-configs.git",
    );
  });

  it("does not change valid values", () => {
    assert.strictEqual(toLabelValue("pr"), "pr");
  });

  it("trims non-alphanumeric characters from the start and end", () => {
    assert.strictEqual(toLabelValue("./envs/pr/"), "envs-pr");
  });
});
