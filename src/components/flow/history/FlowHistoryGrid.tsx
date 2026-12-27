import type { JSX } from "react";
import { Link } from "react-router";

import { ElapsedTime } from "src/components/elapsedtime/ElapsedTime.tsx";
import styles from "src/components/flow/history/FlowHistoryGrid.module.css";
import { LoadIcon } from "src/components/icons/LoadIcon.tsx";
import { flowDefaultStepName } from "src/data/data.ts";
import type { Step } from "src/data/types/flowTypes.ts";
import { StepSources } from "src/data/types/flowTypes.ts";
import type {
  NodePhase,
  Workflow,
  WorkflowMemoStatusNode,
} from "src/data/types/workflowTypes.ts";
import { NodePhases, TemplateNames } from "src/data/types/workflowTypes.ts";
import {
  BUILD_DISPLAY_NAME,
  CREATE_PR_DISPLAY_NAME,
  PUBLISH_DISPLAY_NAME,
} from "src/utils/flowUtil.ts";
import { getDisplayRepoPath } from "src/utils/gitUtil.ts";
import {
  EXIT_NODE_NAME,
  getMemoResourcePath,
  getMemoTriggerDisplayName,
  isDeployStepSkipped,
} from "src/utils/workflowUtil.ts";

interface FlowHistoryGridProps {
  flowSteps: Step[];
  workflow: Workflow;
  workflowBaseUrl: string;
  isSelected: boolean;
  selectedNodeName: string;
}
function FlowHistoryGrid({
  flowSteps,
  workflow,
  workflowBaseUrl,
  isSelected,
  selectedNodeName,
}: FlowHistoryGridProps): JSX.Element {
  const nodesPendingCreation = flowSteps.filter(
    (flowStep) => workflow.memo.nodes[flowDefaultStepName(flowStep)] == null,
  );

  return (
    <div className={styles.historyGrid}>
      {workflow.memo.sortedNodes
        .filter(
          (node) =>
            node.displayName !== EXIT_NODE_NAME ||
            node.phase === NodePhases.Error ||
            node.phase === NodePhases.Failed,
        )
        .map((node) => (
          <FlowHistoryGridItem
            key={node.displayName}
            nodeTitleName={getNodeTitleName(node)}
            nodeDisplayName={node.displayName}
            nodePhase={node.phase}
            nodeOutputMap={node.outputMap}
            nodeDuration={node.duration}
            nodeStartedAt={node.startedAt}
            workflowBaseUrl={workflowBaseUrl}
            isSelected={isSelected && selectedNodeName === node.displayName}
          />
        ))}
      {nodesPendingCreation.map((nodePendingCreation) => (
        <FlowHistoryGridItem
          key={flowDefaultStepName(nodePendingCreation)}
          nodeTitleName={getNodePendingCreationTitleName(nodePendingCreation)}
          nodeDisplayName={flowDefaultStepName(nodePendingCreation)}
          nodePhase={NodePhases.Pending}
          nodeOutputMap={{}}
          nodeDuration={undefined}
          nodeStartedAt={undefined}
          workflowBaseUrl={workflowBaseUrl}
          isSelected={
            isSelected &&
            selectedNodeName === flowDefaultStepName(nodePendingCreation)
          }
        />
      ))}
    </div>
  );
}

function getNodeTitleName(node: WorkflowMemoStatusNode): string {
  const { template } = node;
  switch (template) {
    case TemplateNames.GiteaStatusStart:
    case TemplateNames.GitHubCheckStart: {
      return getMemoTriggerDisplayName(
        node.parameterMap,
        node.templateParameterMap,
      );
    }
    case TemplateNames.DockerBuildTest: {
      return BUILD_DISPLAY_NAME;
    }
    case TemplateNames.DockerBuildTestPublish: {
      return PUBLISH_DISPLAY_NAME;
    }
    case TemplateNames.ArgoCD:
    case TemplateNames.ArgoCDGitea:
    case TemplateNames.ArgoCDGitHub: {
      const resourcePath = getMemoResourcePath(
        node.parameterMap,
        node.templateParameterMap,
      );
      return getDisplayRepoPath(resourcePath, resourcePath);
    }
    case TemplateNames.CreatePR:
    case TemplateNames.GiteaCreatePR:
    case TemplateNames.GitHubCreatePR: {
      return CREATE_PR_DISPLAY_NAME;
    }
    case TemplateNames.GiteaStatusComplete:
    case TemplateNames.GitHubCheckComplete: {
      return EXIT_NODE_NAME;
    }
    default: {
      template satisfies never;
      console.log("invalid template name in history grid");
      console.log(template);
      throw new FlowHistoryGridError("invalid template name in history grid");
    }
  }
}

function getNodePendingCreationTitleName(nodePendingCreation: Step): string {
  switch (nodePendingCreation.stepSource) {
    case StepSources.DockerBuildTest: {
      return BUILD_DISPLAY_NAME;
    }
    case StepSources.DockerBuildTestPublish: {
      return PUBLISH_DISPLAY_NAME;
    }
    case StepSources.GitHubCreatePR: {
      return CREATE_PR_DISPLAY_NAME;
    }
    case StepSources.ArgoCD: {
      const { repoPath } = nodePendingCreation;
      return getDisplayRepoPath(repoPath, repoPath);
    }
    default: {
      nodePendingCreation satisfies never;
      console.log("invalid step source for node pending creation");
      console.log(nodePendingCreation);
      throw new FlowHistoryGridError(
        "invalid step source for node pending creation",
      );
    }
  }
}

interface FlowHistoryGridItemProps {
  nodeTitleName: string;
  nodeDisplayName: string;
  nodePhase: NodePhase;
  nodeOutputMap: Record<string, string>;
  nodeDuration: string | undefined;
  nodeStartedAt: Date | undefined;
  workflowBaseUrl: string;
  isSelected: boolean;
}
function FlowHistoryGridItem({
  nodeTitleName,
  nodeDisplayName,
  nodePhase,
  nodeOutputMap,
  nodeDuration,
  nodeStartedAt,
  workflowBaseUrl,
  isSelected,
}: FlowHistoryGridItemProps): JSX.Element {
  let itemClassName = isSelected
    ? styles.historyGridItemSelected
    : styles.historyGridItem;
  let iconComponent;

  if (isDeployStepSkipped(nodeOutputMap)) {
    itemClassName = `${itemClassName} ${styles.historyGridPending}`;
    iconComponent = (
      <i className={`nf nf-md-cancel ${styles.historyGridIcon}`} />
    );
  } else {
    switch (nodePhase) {
      case NodePhases.Succeeded:
        itemClassName = `${itemClassName} ${styles.historyGridSuccess}`;
        iconComponent = (
          <i className={`nf nf-fa-circle_check ${styles.historyGridIcon}`} />
        );
        break;
      case NodePhases.Error:
        itemClassName = `${itemClassName} ${styles.historyGridDanger}`;
        iconComponent = (
          <i className={`nf nf-md-cancel ${styles.historyGridIcon}`} />
        );
        break;
      case NodePhases.Failed:
        itemClassName = `${itemClassName} ${styles.historyGridDanger}`;
        iconComponent = (
          <i className={`nf nf-fa-circle_xmark ${styles.historyGridIcon}`} />
        );
        break;
      case NodePhases.Running:
        itemClassName = `${itemClassName} ${styles.historyGridRunning}`;
        iconComponent = <LoadIcon className={styles.historyGridIcon} />;
        break;
      case NodePhases.Pending:
        itemClassName = `${itemClassName} ${styles.historyGridPending}`;
        iconComponent = (
          <i className={`nf nf-fa-clock ${styles.historyGridIcon}`} />
        );
        break;
      case NodePhases.Skipped:
      case NodePhases.Omitted:
        itemClassName = `${itemClassName} ${styles.historyGridPending}`;
        iconComponent = (
          <i className={`nf nf-md-cancel ${styles.historyGridIcon}`} />
        );
        break;
      default:
        nodePhase satisfies never;
        console.log("unknown node phase:");
        console.log(nodePhase);
        throw new FlowHistoryGridError(
          `unknown phase for node: ${nodeDisplayName}`,
        );
    }
  }

  return (
    <Link
      to={`${workflowBaseUrl}?node=${nodeDisplayName}`}
      className={itemClassName}
      title={nodeDisplayName}
    >
      <div className={styles.historyGridText}>
        {iconComponent}
        <span className={styles.historyGridNodeTitle}>{nodeTitleName}</span>
        <NodeDuration
          nodeDuration={nodeDuration}
          nodePhase={nodePhase}
          nodeStartedAt={nodeStartedAt}
        />
      </div>
    </Link>
  );
}

interface NodeDurationProps {
  nodePhase: NodePhase;
  nodeDuration: string | undefined;
  nodeStartedAt: Date | undefined;
}
function NodeDuration({
  nodePhase,
  nodeDuration,
  nodeStartedAt,
}: NodeDurationProps): JSX.Element | null {
  if (nodeDuration == null) {
    if (nodePhase === NodePhases.Running && nodeStartedAt != null) {
      return (
        <span className={styles.historyGridNodeDuration}>
          <ElapsedTime startedAt={nodeStartedAt} />
        </span>
      );
    }
    return null;
  }
  return <span className={styles.historyGridNodeDuration}>{nodeDuration}</span>;
}

class FlowHistoryGridError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export { FlowHistoryGrid };
