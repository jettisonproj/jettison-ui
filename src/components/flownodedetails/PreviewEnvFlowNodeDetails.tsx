import type { JSX } from "react";

import type { FlowNode } from "src/components/flow/graph/FlowGraph.tsx";
import { FlowGraph } from "src/components/flow/graph/FlowGraph.tsx";
import { FlowNodeHistory } from "src/components/flownodedetails/history/FlowNodeHistory.tsx";
import { PreviewEnvPodGrid } from "src/components/flownodedetails/podresources/PreviewEnvPodGrid.tsx";
import styles from "src/components/flownodedetails/PreviewEnvFlowNodeDetails.module.css";
import { FlowNodeDetailsNavHeader } from "src/components/header/NavHeader.tsx";
import type { PreviewEnvStep } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";

interface PreviewEnvFlowNodeDetailsProps {
  repoOrg: string;
  repoName: string;
  nodeName: string;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  flowNodeBaseUrl: string;
  selectedWorkflow?: string;
  stepNode: FlowNode;
  sortedWorkflows: Workflow[];
  previewEnvStep: PreviewEnvStep;
}
function PreviewEnvFlowNodeDetails({
  repoOrg,
  repoName,
  nodeName,
  isPrFlow,
  isGiteaFlow,
  flowNodeBaseUrl,
  selectedWorkflow,
  stepNode,
  sortedWorkflows,
  previewEnvStep,
}: PreviewEnvFlowNodeDetailsProps): JSX.Element {
  return (
    <>
      <FlowNodeDetailsNavHeader
        repoOrg={repoOrg}
        repoName={repoName}
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        nodeName={nodeName}
      />
      <FlowGraph flowNodes={[stepNode]} flowEdges={[]} />
      <h2 className={styles.podResourcesSectionTitle}>Pod Resources</h2>
      <div className={styles.podResources}>
        <PreviewEnvPodGrid
          // The repoOrg and namespace are expected to match
          namespace={repoOrg}
          repoUrl={previewEnvStep.repoUrl}
          repoPath={previewEnvStep.repoPath}
        />
      </div>
      <h2 className={styles.deployHistorySectionTitle}>Deployment History</h2>
      <FlowNodeHistory
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        flowNodeBaseUrl={flowNodeBaseUrl}
        repoOrg={repoOrg}
        workflows={sortedWorkflows}
        selectedWorkflow={selectedWorkflow}
        nodeName={nodeName}
      />
    </>
  );
}

export { PreviewEnvFlowNodeDetails };
