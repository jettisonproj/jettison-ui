import type { JSX } from "react";

import styles from "src/components/flow/graph/nodes/FlowGraphNode.module.css";
import {
  FlowGraphLoading,
  FlowGraphNode,
  FlowGraphNodeInfo,
} from "src/components/flow/graph/nodes/FlowGraphNode.tsx";
import type { Trigger } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import {
  getTriggerDetailsLink,
  getTriggerDisplayName,
} from "src/utils/flowUtil.ts";
import { getLastWorkflowNodeForTrigger } from "src/utils/workflowUtil.ts";

interface FlowGraphGitHubTriggerProps {
  repoOrg: string;
  repoName: string;
  titleIconClass: string;
  trigger: Trigger;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
}
function FlowGraphGitHubTrigger({
  repoOrg,
  repoName,
  titleIconClass,
  trigger,
  isPrFlow,
  isGiteaFlow,
  workflows,
}: FlowGraphGitHubTriggerProps): JSX.Element {
  const displayEvent = getTriggerDisplayName(isPrFlow);
  const triggerDetailsLink = getTriggerDetailsLink(
    repoOrg,
    repoName,
    isPrFlow,
    trigger,
  );
  return (
    <FlowGraphNode
      headerClass={styles.nodeRowHeader}
      headerLink={triggerDetailsLink}
      titleIcon={`nf ${titleIconClass} ${styles.githubIcon}`}
      titleText={displayEvent}
    >
      <FlowGraphGitHubNode
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        workflows={workflows}
      />
    </FlowGraphNode>
  );
}

interface FlowGraphGitHubNodeProps {
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
}
function FlowGraphGitHubNode({
  isPrFlow,
  isGiteaFlow,
  workflows,
}: FlowGraphGitHubNodeProps): JSX.Element {
  const workflowNode = getLastWorkflowNodeForTrigger(workflows);
  if (workflowNode == null) {
    return <FlowGraphLoading />;
  }
  return (
    <FlowGraphNodeInfo
      isPrFlow={isPrFlow}
      isGiteaFlow={isGiteaFlow}
      workflowNode={workflowNode}
    />
  );
}

export { FlowGraphGitHubTrigger };
