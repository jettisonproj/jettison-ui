import type { JSX } from "react";
import { Link } from "react-router";

import styles from "src/components/flow/graph/nodes/FlowGraphNode.module.css";
import {
  FlowGraphLoading,
  FlowGraphNode,
  FlowGraphNodeInfo,
} from "src/components/flow/graph/nodes/FlowGraphNode.tsx";
import type { PreviewEnvStep } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import {
  PREVIEW_ENV_DISPLAY_NAME,
  getStepDetailsLink,
} from "src/utils/flowUtil.ts";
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
  step: PreviewEnvStep;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
  stepDetailsLink: string;
}
function FlowGraphPreviewEnvNode({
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

  // todo display the number of preview environments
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
        <span className={styles.nodeTextSub}>X Preview Environments</span>
      </Link>
    </>
  );
}

export { FlowGraphPreviewEnvStep };
