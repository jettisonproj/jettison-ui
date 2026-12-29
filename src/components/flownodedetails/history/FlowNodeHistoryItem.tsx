import type { JSX } from "react";

import styles from "src/components/flow/history/FlowHistoryItem.module.css";
import {
  FlowHistoryDetails,
  FlowHistorySubtitle,
  FlowHistoryTitle,
} from "src/components/flow/history/FlowHistoryItem.tsx";
import { FlowNodeSelectedHistoryItem } from "src/components/flownodedetails/history/FlowNodeSelectedHistoryItem.tsx";
import type { Workflow } from "src/data/types/workflowTypes.ts";

interface FlowNodeHistoryItemProps {
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  flowNodeBaseUrl: string;
  repoOrg: string;
  workflow: Workflow;
  isSelected: boolean;
  nodeName: string;
}
function FlowNodeHistoryItem({
  isPrFlow,
  isGiteaFlow,
  flowNodeBaseUrl,
  repoOrg,
  workflow,
  isSelected,
  nodeName,
}: FlowNodeHistoryItemProps): JSX.Element {
  const workflowBaseUrl = `${flowNodeBaseUrl}/workflows/${workflow.metadata.name}`;
  const historyItemClassName = isSelected
    ? styles.historyItemBase
    : styles.historyItem;

  return (
    <div className={historyItemClassName}>
      <FlowHistoryTitle
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        workflow={workflow}
        repoOrg={repoOrg}
        isSelected={isSelected}
      />
      <FlowHistorySubtitle isGiteaFlow={isGiteaFlow} workflow={workflow} />
      <FlowHistoryDetails
        workflow={workflow}
        flowBaseUrl={flowNodeBaseUrl}
        isSelected={isSelected}
      />
      {isSelected && (
        <FlowNodeSelectedHistoryItem
          workflow={workflow}
          workflowBaseUrl={workflowBaseUrl}
          nodeName={nodeName}
        />
      )}
    </div>
  );
}

export { FlowNodeHistoryItem };
