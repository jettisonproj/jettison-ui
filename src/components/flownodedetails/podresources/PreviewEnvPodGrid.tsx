import type { JSX } from "react";
import { useContext, useEffect, useMemo } from "react";

import styles from "src/components/flownodedetails/podresources/ArgoCDPodGrid.module.css";
import { ArgoCDPod } from "src/components/flownodedetails/podresources/ArgoCDPodGrid.tsx";
import { FlowWebSocketContext, PodsContext } from "src/providers/contexts.ts";
import {
  FlowMessageTypes,
  ResourceSubscriptionTypes,
} from "src/providers/flowWebSocket.ts";
import { getPreviewEnvPods } from "src/utils/resourceUtil.ts";

interface PreviewEnvPodGridProps {
  namespace: string;
  repoUrl: string;
  repoPath: string;
}
function PreviewEnvPodGrid({
  namespace,
  repoUrl,
  repoPath,
}: PreviewEnvPodGridProps): JSX.Element {
  const pods = useContext(PodsContext);
  const flowWebSocket = useContext(FlowWebSocketContext);

  // The graph node only subscribes once the step has a workflow, so subscribe here as well
  useEffect(() => {
    flowWebSocket.send({
      messageType: FlowMessageTypes.resourceSubscription,
      messageData: {
        subscriptionType: ResourceSubscriptionTypes.previewEnv,
        namespace,
        repoUrl,
        repoPath,
      },
    });
  }, [flowWebSocket, namespace, repoUrl, repoPath]);

  const namespacePods = pods?.get(namespace);
  const previewEnvPods = useMemo(
    () => getPreviewEnvPods(namespacePods, repoUrl, repoPath),
    [namespacePods, repoUrl, repoPath],
  );

  // The pods context stays null until a pod exists, so there is no separate loading state
  if (previewEnvPods.length === 0) {
    return <div>No preview environment pods found</div>;
  }

  return (
    <div className={styles.podGrid}>
      {previewEnvPods.map((pod) => (
        <ArgoCDPod
          key={pod.metadata.name}
          pod={pod}
          showPodArtifacts={false}
          showPreviewEnvLink={true}
          // Each preview environment has its own revision, so there is no version drift to show
          lastWorkflowRevision={undefined}
        />
      ))}
    </div>
  );
}

export { PreviewEnvPodGrid };
