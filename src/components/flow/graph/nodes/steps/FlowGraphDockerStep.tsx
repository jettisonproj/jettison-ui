import type { JSX } from "react";

import styles from "src/components/flow/graph/nodes/FlowGraphNode.module.css";
import {
  FlowGraphLoading,
  FlowGraphNode,
  FlowGraphNodeInfo,
} from "src/components/flow/graph/nodes/FlowGraphNode.tsx";
import type { DockerBuildStep } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import { BUILD_DISPLAY_NAME, getStepDetailsLink } from "src/utils/flowUtil.ts";
import { getRepoCommitPathLink } from "src/utils/gitUtil.ts";
import {
  getLastWorkflowNodeForStep,
  getNodeDockerfilePath,
  getWorkflowRepo,
  getWorkflowRevision,
} from "src/utils/workflowUtil.ts";

interface FlowGraphDockerStepProps {
  repoOrg: string;
  repoName: string;
  step: DockerBuildStep;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
}
function FlowGraphDockerStep({
  repoOrg,
  repoName,
  step,
  isPrFlow,
  isGiteaFlow,
  workflows,
}: FlowGraphDockerStepProps): JSX.Element {
  const stepDetailsLink = getStepDetailsLink(repoOrg, repoName, isPrFlow, step);

  return (
    <FlowGraphNode
      headerClass={styles.nodeRowHeader}
      headerLink={stepDetailsLink}
      titleIcon={`nf nf-fa-docker ${styles.dockerIcon}`}
      titleText={BUILD_DISPLAY_NAME}
    >
      <FlowGraphDockerNode
        step={step}
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        workflows={workflows}
      />
    </FlowGraphNode>
  );
}

interface FlowGraphDockerNodeProps {
  step: DockerBuildStep;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflows: Workflow[];
}
function FlowGraphDockerNode({
  step,
  isPrFlow,
  isGiteaFlow,
  workflows,
}: FlowGraphDockerNodeProps): JSX.Element {
  const workflowNode = getLastWorkflowNodeForStep(step, workflows);
  if (workflowNode == null) {
    return <FlowGraphLoading />;
  }
  const { workflow, node } = workflowNode;
  const { parameterMap: workflowParameters } = workflow.memo;
  const { parameterMap: nodeParameters, templateParameterMap } = node;

  const repoUrl = getWorkflowRepo(workflowParameters);
  const commitSha = getWorkflowRevision(workflowParameters);
  const dockerfilePath = getNodeDockerfilePath(
    nodeParameters,
    templateParameterMap,
  );
  const repoLink = getRepoCommitPathLink(
    repoUrl,
    commitSha,
    dockerfilePath,
    isGiteaFlow,
  );
  return (
    <>
      <FlowGraphNodeInfo
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        workflowNode={workflowNode}
      />
      <div className={styles.nodeDivider} />
      <a
        className={styles.nodeRowLink}
        href={repoLink}
        target="_blank"
        rel="noreferrer"
      >
        <i className={`nf nf-fa-file_text_o ${styles.dockerfileIcon}`} />
        <span className={styles.nodeTextSub}>{dockerfilePath}</span>
      </a>
    </>
  );
}

export { FlowGraphDockerStep };
