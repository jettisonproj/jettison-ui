import { assert, describe, it } from "vitest";

import { ResourceKinds } from "src/data/types/baseResourceTypes.ts";
import type { Pod } from "src/data/types/podTypes.ts";
import { PodPhases } from "src/data/types/podTypes.ts";
import {
  getPreviewEnvPods,
  PREVIEW_ENV_REPO_PATH_LABEL,
  PREVIEW_ENV_REPO_URL_LABEL,
  toLabelValue,
} from "src/utils/resourceUtil.ts";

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

describe("getPreviewEnvPods", () => {
  const repoUrl = "https://github.com/org/repo.git";
  const repoPath = "envs/pr";

  function getTestPod(name: string, labels?: Record<string, string>): Pod {
    return {
      kind: ResourceKinds.Pod,
      metadata: {
        namespace: "org",
        name,
        labels,
      },
      spec: { containers: [], initContainers: [] },
      status: { phase: PodPhases.Running },
    };
  }

  it("returns no pods when the namespace has no pods", () => {
    assert.deepEqual(getPreviewEnvPods(undefined, repoUrl, repoPath), []);
  });

  it("returns only the pods matching both the repo url and path", () => {
    const repoUrlLabel = "https-github.com-org-repo.git";
    const matchingPod = getTestPod("matching", {
      [PREVIEW_ENV_REPO_URL_LABEL]: repoUrlLabel,
      [PREVIEW_ENV_REPO_PATH_LABEL]: "envs-pr",
    });
    const pods = [
      matchingPod,
      getTestPod("no-labels"),
      getTestPod("other-path", {
        [PREVIEW_ENV_REPO_URL_LABEL]: repoUrlLabel,
        [PREVIEW_ENV_REPO_PATH_LABEL]: "envs-other",
      }),
      getTestPod("other-url", {
        [PREVIEW_ENV_REPO_URL_LABEL]: "https-github.com-org-other.git",
        [PREVIEW_ENV_REPO_PATH_LABEL]: "envs-pr",
      }),
    ];
    const namespacePods = new Map(pods.map((pod) => [pod.metadata.name, pod]));

    assert.deepEqual(getPreviewEnvPods(namespacePods, repoUrl, repoPath), [
      matchingPod,
    ]);
  });
});
