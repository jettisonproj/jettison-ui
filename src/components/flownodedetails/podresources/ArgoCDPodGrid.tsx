import type { JSX } from "react";
import { useContext, useEffect, useMemo } from "react";

import styles from "src/components/flownodedetails/podresources/ArgoCDPodGrid.module.css";
import type { ApplicationStatusResource } from "src/data/types/applicationTypes.ts";
import type { Pod } from "src/data/types/podTypes.ts";
import { PodPhases } from "src/data/types/podTypes.ts";
import { FlowWebSocketContext, PodsContext } from "src/providers/contexts.ts";
import {
  FlowMessageTypes,
  ResourceSubscriptionTypes,
} from "src/providers/flowWebSocket.ts";
import {
  APP_VERSION_LABEL,
  JETTISON_APP_LABEL,
  POD_APP_LABEL,
  PREVIEW_ENV_URL_ANNOTATION,
} from "src/utils/resourceUtil.ts";
import {
  getContainerLogUiUrl,
  getLogArchiveUiUrl,
} from "src/utils/workflowUtil.ts";

interface ArgoCDPodGridProps {
  rolloutResource: ApplicationStatusResource | null;
  lastWorkflowRevision: string | undefined;
}
function ArgoCDPodGrid({
  rolloutResource,
  lastWorkflowRevision,
}: ArgoCDPodGridProps): JSX.Element {
  const pods = useContext(PodsContext);
  const flowWebSocket = useContext(FlowWebSocketContext);

  useEffect(() => {
    if (rolloutResource == null) {
      return;
    }
    flowWebSocket.send({
      messageType: FlowMessageTypes.resourceSubscription,
      messageData: {
        subscriptionType: ResourceSubscriptionTypes.pod,
        namespace: rolloutResource.namespace,
        name: rolloutResource.name,
      },
    });
  }, [flowWebSocket, rolloutResource]);

  if (rolloutResource == null || pods == null) {
    return <div className={styles.podGridSkeleton} />;
  }

  return (
    <ArgoCDNamespacePodGrid
      rolloutResource={rolloutResource}
      namespacePods={pods.get(rolloutResource.namespace)}
      lastWorkflowRevision={lastWorkflowRevision}
    />
  );
}

interface ArgoCDNamespacePodGridProps {
  rolloutResource: ApplicationStatusResource;
  namespacePods: Map<string, Pod> | undefined;
  lastWorkflowRevision: string | undefined;
}
function ArgoCDNamespacePodGrid({
  rolloutResource,
  namespacePods,
  lastWorkflowRevision,
}: ArgoCDNamespacePodGridProps): JSX.Element {
  const rolloutPods = useMemo(() => {
    if (namespacePods == null) {
      return null;
    }
    return Array.from(namespacePods.values()).filter((namespacePod) => {
      const { labels } = namespacePod.metadata;
      if (labels == null) {
        return false;
      }

      return (
        labels[JETTISON_APP_LABEL] === rolloutResource.name &&
        labels[POD_APP_LABEL] === rolloutResource.name
      );
    });
  }, [namespacePods, rolloutResource.name]);

  if (rolloutPods == null || rolloutPods.length === 0) {
    return (
      <div>
        No pods found for rollout: {rolloutResource.namespace}/
        {rolloutResource.name}
      </div>
    );
  }

  return (
    <div className={styles.podGrid}>
      {rolloutPods.map((pod) => (
        <ArgoCDPod
          key={pod.metadata.name}
          pod={pod}
          showPodArtifacts={false}
          showPreviewEnvLink={false}
          lastWorkflowRevision={lastWorkflowRevision}
        />
      ))}
    </div>
  );
}

interface ArgoCDPodProps {
  pod: Pod;
  // Show a link to the pod artifacts (e.g. for integration test pods)
  showPodArtifacts: boolean;
  // Show a link to the preview environment of the pod
  showPreviewEnvLink: boolean;
  lastWorkflowRevision: string | undefined;
}
function ArgoCDPod({
  pod,
  showPodArtifacts,
  showPreviewEnvLink,
  lastWorkflowRevision,
}: ArgoCDPodProps): JSX.Element {
  const { namespace, name: podName } = pod.metadata;
  const { phase: podPhase, containerStatuses } = pod.status;
  const podVersion = pod.metadata.labels?.[APP_VERSION_LABEL];
  const appName = pod.metadata.labels?.[JETTISON_APP_LABEL];
  const previewEnvUrl = pod.metadata.annotations?.[PREVIEW_ENV_URL_ANNOTATION];
  const numContainers = containerStatuses?.length ?? "-";
  const readyContainers =
    containerStatuses?.reduce(
      (acc, containerStatus) => acc + (containerStatus.ready ? 1 : 0),
      0,
    ) ?? "-";

  let itemClassName;
  let iconComponent;

  switch (podPhase) {
    case PodPhases.Succeeded:
    case PodPhases.Running:
      if (lastWorkflowRevision == null || lastWorkflowRevision === podVersion) {
        itemClassName = `${styles.podGridItem} ${styles.podGridSuccess}`;
        iconComponent = (
          <i className={`nf nf-fa-circle_check ${styles.podGridIcon}`} />
        );
      } else {
        itemClassName = `${styles.podGridItem} ${styles.podGridDrift}`;
        iconComponent = (
          <i className={`nf nf-fa-recycle ${styles.podGridIcon}`} />
        );
      }
      break;
    case PodPhases.Failed:
      itemClassName = `${styles.podGridItem} ${styles.podGridDanger}`;
      iconComponent = (
        <i className={`nf nf-fa-circle_xmark ${styles.podGridIcon}`} />
      );
      break;
    case PodPhases.Pending:
      itemClassName = `${styles.podGridItem} ${styles.podGridPending}`;
      iconComponent = <i className={`nf nf-fa-clock ${styles.podGridIcon}`} />;
      break;
    default:
      podPhase satisfies never;
      console.log("unknown pod phase:");
      console.log(podPhase);
      throw new ArgoCDPodGridError(`unknown phase for pod: ${podName}`);
  }

  return (
    <>
      <button popoverTarget={podName} className={itemClassName}>
        {iconComponent}
        <span className={styles.podGridNodeTitle}>{podName}</span>
        <span>
          ({readyContainers}/{numContainers})
        </span>
      </button>
      <div id={podName} className={styles.podGridMenu} popover="auto">
        <div className={styles.podGridMenuItems}>
          <a
            className={styles.podGridMenuItem}
            href={`/api/v1/namespaces/${namespace}/pods/${podName}`}
            target="_blank"
            rel="noreferrer"
          >
            <i
              className={`nf nf-fa-file_text_o ${styles.podGridMenuItemIcon}`}
            />
            View Pod YAML
          </a>
          <a
            className={styles.podGridMenuItem}
            href={getContainerLogUiUrl(namespace, podName)}
            target="_blank"
            rel="noreferrer"
          >
            <i
              className={`nf nf-fa-external_link ${styles.podGridMenuItemIcon}`}
            />
            View Pod Logs
          </a>
          {showPodArtifacts && appName && podVersion && (
            <a
              className={styles.podGridMenuItem}
              href={getLogArchiveUiUrl(
                `rollout-artifacts/${namespace}/${appName}/${podVersion}/${podName}/`,
              )}
              target="_blank"
              rel="noreferrer"
            >
              <i
                className={`nf nf-fa-external_link ${styles.podGridMenuItemIcon}`}
              />
              View Pod Artifacts
            </a>
          )}
          {showPreviewEnvLink && previewEnvUrl && (
            <a
              className={styles.podGridMenuItem}
              href={`https://${previewEnvUrl}`}
              target="_blank"
              rel="noreferrer"
            >
              <i className={`nf nf-fa-eye ${styles.podGridMenuItemIcon}`} />
              View Preview Environment
            </a>
          )}
        </div>
      </div>
    </>
  );
}

class ArgoCDPodGridError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export { ArgoCDPod, ArgoCDPodGrid };
