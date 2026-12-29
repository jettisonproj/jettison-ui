import { assert, describe, it } from "vitest";

import {
  appendGitSuffix,
  getDisplayCommit,
  getDisplayRepoPath,
  getGiteaRepoOrgName,
  getGithubRepoOrgName,
  getRepoAuthorLink,
  getRepoCommitLink,
  getRepoCommitPathLink,
  getRepoOrgAndName,
  getRepoPathLink,
  getRepoPrLink,
  getRepoPrsLink,
  getRepoTreeLink,
  GitUtilError,
  sortByRepoName,
  trimBranchPrefix,
  trimGitSuffix,
} from "src/utils/gitUtil.ts";

describe("appendGitSuffix", () => {
  it("appends .git when missing", () => {
    assert.strictEqual(
      appendGitSuffix("https://github.com/org/repo"),
      "https://github.com/org/repo.git",
    );
  });

  it("is idempotent when .git already present", () => {
    assert.strictEqual(
      appendGitSuffix("https://github.com/org/repo.git"),
      "https://github.com/org/repo.git",
    );
  });
});

describe("trimGitSuffix", () => {
  it("removes .git suffix", () => {
    assert.strictEqual(
      trimGitSuffix("https://github.com/org/repo.git"),
      "https://github.com/org/repo",
    );
  });

  it("is idempotent when .git not present", () => {
    assert.strictEqual(
      trimGitSuffix("https://github.com/org/repo"),
      "https://github.com/org/repo",
    );
  });
});

describe("trimBranchPrefix", () => {
  it("removes refs/heads/ prefix", () => {
    assert.strictEqual(trimBranchPrefix("refs/heads/main"), "main");
  });

  it("is idempotent when prefix not present", () => {
    assert.strictEqual(trimBranchPrefix("main"), "main");
  });
});

describe("getDisplayCommit", () => {
  it("returns first 7 characters of a full hash", () => {
    assert.strictEqual(getDisplayCommit("abc1234567890def"), "abc1234");
  });

  it("returns the full string when shorter than 7 characters", () => {
    assert.strictEqual(getDisplayCommit("abc"), "abc");
  });
});

describe("getRepoTreeLink", () => {
  it("builds GitHub tree link with explicit baseRef", () => {
    assert.strictEqual(
      getRepoTreeLink("https://github.com/org/repo.git", false, "develop"),
      "https://github.com/org/repo/tree/develop",
    );
  });

  it("uses GitHub default baseRef (main) when undefined", () => {
    assert.strictEqual(
      getRepoTreeLink("https://github.com/org/repo.git", false, undefined),
      "https://github.com/org/repo/tree/main",
    );
  });

  it("trims GitHub .git suffix from the URL", () => {
    assert.strictEqual(
      getRepoTreeLink("https://github.com/org/repo.git", false, "main"),
      "https://github.com/org/repo/tree/main",
    );
  });

  it("builds Gitea tree link with explicit baseRef", () => {
    assert.strictEqual(
      getRepoTreeLink("http://gitea.gitea:3000/org/repo.git", true, "develop"),
      "http://gitea.localhost/org/repo/src/branch/develop",
    );
  });
});

describe("getRepoPathLink", () => {
  it("appends Github path to the tree link", () => {
    assert.strictEqual(
      getRepoPathLink(
        "https://github.com/org/repo.git",
        false,
        "main",
        "src/index.ts",
      ),
      "https://github.com/org/repo/tree/main/src/index.ts",
    );
  });

  it("appends Gitea path to the tree link", () => {
    assert.strictEqual(
      getRepoPathLink(
        "http://gitea.gitea:3000/org/repo.git",
        true,
        "main",
        "src/index.ts",
      ),
      "http://gitea.localhost/org/repo/src/branch/main/src/index.ts",
    );
  });
});

describe("getRepoAuthorLink", () => {
  it("filters GitHub commits with branch and author", () => {
    assert.strictEqual(
      getRepoAuthorLink(
        "https://github.com/org/repo.git",
        "main",
        "user",
        false,
      ),
      "https://github.com/org/repo/commits/main?author=user",
    );
  });

  it("filters Gitea commits with branch and author", () => {
    assert.strictEqual(
      getRepoAuthorLink(
        "http://gitea.gitea:3000/org/repo.git",
        "main",
        "user",
        true,
      ),
      "http://gitea.localhost/org/repo/commits/branch/main/search?q=author%3Auser",
    );
  });
});

describe("getRepoCommitLink", () => {
  it("builds GitHub commit link and trims .git suffix", () => {
    assert.strictEqual(
      getRepoCommitLink("https://github.com/org/repo.git", "abc1234", false),
      "https://github.com/org/repo/commit/abc1234",
    );
  });

  it("builds Gitea commit link and trims .git suffix", () => {
    assert.strictEqual(
      getRepoCommitLink(
        "http://gitea.gitea:3000/org/repo.git",
        "abc1234",
        true,
      ),
      "http://gitea.localhost/org/repo/commit/abc1234",
    );
  });
});

describe("getRepoCommitPathLink", () => {
  it("builds GitHub blob link for a path at a commit", () => {
    assert.strictEqual(
      getRepoCommitPathLink(
        "https://github.com/org/repo.git",
        "abc1234",
        "src/index.ts",
        false,
      ),
      "https://github.com/org/repo/blob/abc1234/src/index.ts",
    );
  });

  it("builds Gitea blob link for a path at a commit", () => {
    assert.strictEqual(
      getRepoCommitPathLink(
        "http://gitea.gitea:3000/org/repo.git",
        "abc1234",
        "src/index.ts",
        true,
      ),
      "http://gitea.localhost/org/repo/blob/abc1234/src/index.ts",
    );
  });
});

describe("getRepoPrLink", () => {
  it("builds GitHub pull request link and trims .git suffix", () => {
    assert.strictEqual(
      getRepoPrLink("https://github.com/org/repo.git", "42", false),
      "https://github.com/org/repo/pull/42",
    );
  });

  it("builds Gitea pull request link and trims .git suffix", () => {
    assert.strictEqual(
      getRepoPrLink("http://gitea.gitea:3000/org/repo.git", "42", true),
      "http://gitea.localhost/org/repo/pulls/42",
    );
  });
});

describe("getRepoPrsLink", () => {
  it("builds GitHub pull requests link and trims .git suffix", () => {
    assert.strictEqual(
      getRepoPrsLink("https://github.com/org/repo.git", false),
      "https://github.com/org/repo/pulls",
    );
  });

  it("builds Gitea pull requests link and trims .git suffix", () => {
    assert.strictEqual(
      getRepoPrsLink("http://gitea.gitea:3000/org/repo.git", true),
      "http://gitea.localhost/org/repo/pulls",
    );
  });
});

describe("getGithubRepoOrgName", () => {
  it("strips GitHub prefix and .git suffix", () => {
    assert.strictEqual(
      getGithubRepoOrgName("https://github.com/org/repo.git"),
      "org/repo",
    );
  });

  it("is idempotent on already-processed org/name", () => {
    assert.strictEqual(getGithubRepoOrgName("org/repo"), "org/repo");
  });
});

describe("getGiteaRepoOrgName", () => {
  it("strips Gitea prefix and .git suffix", () => {
    assert.strictEqual(
      getGiteaRepoOrgName("http://gitea.gitea:3000/org/repo.git"),
      "org/repo",
    );
  });

  it("is idempotent on already-processed org/name", () => {
    assert.strictEqual(getGiteaRepoOrgName("org/repo"), "org/repo");
  });
});

describe("getRepoOrgAndName", () => {
  it("splits a valid org/name string", () => {
    assert.deepEqual(getRepoOrgAndName("org/repo"), ["org", "repo"]);
  });

  it("throws on a string with no slash", () => {
    assert.throws(
      () => getRepoOrgAndName("invalid"),
      GitUtilError,
      "invalid repoOrgName: invalid",
    );
  });

  it("throws on a string with more than one slash", () => {
    assert.throws(
      () => getRepoOrgAndName("a/b/c"),
      GitUtilError,
      "invalid repoOrgName: a/b/c",
    );
  });
});

describe("getDisplayRepoPath", () => {
  it("returns the last path component", () => {
    assert.strictEqual(
      getDisplayRepoPath("https://github.com/org/repo", "default"),
      "repo",
    );
  });

  it("strips .git suffix from the last path component", () => {
    assert.strictEqual(
      getDisplayRepoPath("https://github.com/org/repo.git", "default"),
      "repo",
    );
  });

  it("skips trailing slashes to find the last component", () => {
    assert.strictEqual(
      getDisplayRepoPath("https://github.com/org/repo/", "default"),
      "repo",
    );
  });

  it("returns the defaultValue when the pathname has no meaningful component", () => {
    assert.strictEqual(getDisplayRepoPath("", "default"), "default");
  });
});

describe("sortByRepoName", () => {
  it("sorts repos alphabetically by name", () => {
    const repos = ["org/zebra", "org/apple", "org/mango"];
    assert.deepEqual(repos.sort(sortByRepoName), [
      "org/apple",
      "org/mango",
      "org/zebra",
    ]);
  });

  it("returns 0 for repos with the same name", () => {
    assert.strictEqual(sortByRepoName("org1/repo", "org2/repo"), 0);
  });
});
