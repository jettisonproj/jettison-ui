import type { JSX } from "react";
import { FlowHistoryItem } from "src/components/flow/history/FlowHistoryItem.tsx";
import type { Step } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";

interface FlowHistoryProps {
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  flowSteps: Step[];
  repoOrg: string;
  workflows: Workflow[];
  flowBaseUrl: string;
  selectedWorkflow?: string;
  selectedNodeName: string;
}
function FlowHistory({
  isPrFlow,
  isGiteaFlow,
  flowSteps,
  repoOrg,
  workflows,
  flowBaseUrl,
  selectedWorkflow,
  selectedNodeName,
}: FlowHistoryProps): JSX.Element | JSX.Element[] {
  if (workflows.length === 0) {
    return <p>No flow history found</p>;
  }

  return workflows.map((workflow) => (
    <FlowHistoryItem
      key={workflow.metadata.name}
      isPrFlow={isPrFlow}
      isGiteaFlow={isGiteaFlow}
      flowSteps={flowSteps}
      repoOrg={repoOrg}
      workflow={workflow}
      flowBaseUrl={flowBaseUrl}
      isSelected={workflow.metadata.name === selectedWorkflow}
      selectedNodeName={selectedNodeName}
    />
  ));
}
export { FlowHistory };
