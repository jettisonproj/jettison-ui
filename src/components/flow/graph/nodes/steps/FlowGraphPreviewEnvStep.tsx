import type { JSX } from "react";
import { useContext, useEffect, useMemo } from "react";
import { Link } from "react-router";

import styles from "src/components/flow/graph/nodes/FlowGraphNode.module.css";
import {
  FlowGraphLoading,
  FlowGraphNode,
  FlowGraphNodeInfo,
} from "src/components/flow/graph/nodes/FlowGraphNode.tsx";
import type { PreviewEnvStep } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import { FlowWebSocketContext, PodsContext } from "src/providers/contexts.ts";
import {
  FlowMessageTypes,
  ResourceSubscriptionTypes,
} from "src/providers/flowWebSocket.ts";
import {
  PREVIEW_ENV_DISPLAY_NAME,
  getStepDetailsLink,
} from "src/utils/flowUtil.ts";
import {
  PREVIEW_ENV_REPO_PATH_LABEL,
  PREVIEW_ENV_REPO_URL_LABEL,
  toLabelValue,
} from "src/utils/resourceUtil.ts";
import { getLastWorkflowNodeForStep } from "src/utils/workflowUtil.ts";

interface FlowGraphPreviewEnvStepProps {
  repoOrg: string;
  repoName: string;
  step: PreviewEnvStep;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
}
function FlowGraphPreviewEnvStep({
  repoOrg,
  repoName,
  step,
  isPrFlow,
  isGiteaFlow,
  workflows,
}: FlowGraphPreviewEnvStepProps): JSX.Element {
  const stepDetailsLink = getStepDetailsLink(repoOrg, repoName, isPrFlow, step);

  return (
    <FlowGraphNode
      headerClass={styles.nodeRowHeader}
      headerLink={stepDetailsLink}
      titleIcon={`nf nf-fa-cubes ${styles.k8sIcon}`}
      titleText={PREVIEW_ENV_DISPLAY_NAME}
    >
      <FlowGraphPreviewEnvNode
        repoOrg={repoOrg}
        step={step}
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        workflows={workflows}
        stepDetailsLink={stepDetailsLink}
      />
    </FlowGraphNode>
  );
}

interface FlowGraphPreviewEnvNodeProps {
  repoOrg: string;
  step: PreviewEnvStep;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
  stepDetailsLink: string;
}
function FlowGraphPreviewEnvNode({
  repoOrg,
  step,
  isPrFlow,
  isGiteaFlow,
  workflows,
  stepDetailsLink,
}: FlowGraphPreviewEnvNodeProps): JSX.Element {
  const workflowNode = getLastWorkflowNodeForStep(step, workflows);
  if (workflowNode == null) {
    return <FlowGraphLoading />;
  }

  return (
    <>
      <FlowGraphNodeInfo
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        workflowNode={workflowNode}
      />
      <div className={styles.nodeDivider} />
      <Link className={styles.nodeRowLink} to={stepDetailsLink}>
        <i className={`nf nf-fa-cubes ${styles.k8sIcon}`} />
        <FlowGraphPreviewEnvCount
          // The repoOrg and namespace are expected to match
          namespace={repoOrg}
          repoUrl={step.repoUrl}
          repoPath={step.repoPath}
        />
      </Link>
    </>
  );
}

interface FlowGraphPreviewEnvCountProps {
  namespace: string;
  repoUrl: string;
  repoPath: string;
}
function FlowGraphPreviewEnvCount({
  namespace,
  repoUrl,
  repoPath,
}: FlowGraphPreviewEnvCountProps): JSX.Element {
  const pods = useContext(PodsContext);
  const flowWebSocket = useContext(FlowWebSocketContext);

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
  const numPreviewEnvs = useMemo(() => {
    if (namespacePods == null) {
      return 0;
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
    }).length;
  }, [namespacePods, repoUrl, repoPath]);

  return (
    <span className={styles.nodeTextSub}>
      {numPreviewEnvs} Preview Environment{numPreviewEnvs === 1 ? "" : "s"}
    </span>
  );
}

export { FlowGraphPreviewEnvStep };
