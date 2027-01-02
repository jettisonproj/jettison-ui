import type { Pod } from "src/data/types/podTypes.ts";

const APP_VERSION_LABEL = "app.kubernetes.io/version";
const JETTISON_APP_LABEL = "jettison-app";
const POD_APP_LABEL = "app";
const POD_APP_UNDER_TEST_LABEL = "app-under-test";
const PREVIEW_ENV_REPO_URL_LABEL = "jettison.io/preview-env-deploy-repo-url";
const PREVIEW_ENV_REPO_PATH_LABEL = "jettison.io/preview-env-deploy-repo-path";
const PREVIEW_ENV_URL_ANNOTATION = "jettison.io/preview-env-url";

/**
 * Remove the http(s) scheme and the .git suffix, and substitute the characters which are
 * not allowed in k8s label values. For example,
 * https://github.com/org/repo.git becomes github.com_org_repo
 *
 * SOT: https://github.com/jettisonproj/jettison-controller/blob/main/internal/webserver/resource_subscription_message_handler.go
 */
function toLabelValue(value: string): string {
  return (
    value
      .replace(/^https?:\/\/|\.git$/g, "")
      .replace(/[^A-Za-z0-9_.-]+/g, "_")
      // Label values must start and end with an alphanumeric character
      .replace(/^[_.-]+|[_.-]+$/g, "")
  );
}

/**
 * Get the pods which belong to the preview environments for the specified deploy repo
 */
function getPreviewEnvPods(
  namespacePods: Map<string, Pod> | undefined,
  repoUrl: string,
  repoPath: string,
): Pod[] {
  if (namespacePods == null) {
    return [];
  }
  const repoUrlLabel = toLabelValue(repoUrl);
  const repoPathLabel = toLabelValue(repoPath);
  return Array.from(namespacePods.values()).filter((namespacePod) => {
    const { labels: podLabels } = namespacePod.metadata;
    if (podLabels == null) {
      return false;
    }

    return (
      podLabels[PREVIEW_ENV_REPO_URL_LABEL] === repoUrlLabel &&
      podLabels[PREVIEW_ENV_REPO_PATH_LABEL] === repoPathLabel
    );
  });
}

export {
  APP_VERSION_LABEL,
  getPreviewEnvPods,
  JETTISON_APP_LABEL,
  POD_APP_LABEL,
  POD_APP_UNDER_TEST_LABEL,
  PREVIEW_ENV_REPO_PATH_LABEL,
  PREVIEW_ENV_REPO_URL_LABEL,
  PREVIEW_ENV_URL_ANNOTATION,
  toLabelValue,
};
