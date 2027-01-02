import type { JSX } from "react";
import { useContext, useMemo } from "react";
import { useParams } from "react-router";

import {
  getFlowStepNode,
  getFlowTriggerNode,
} from "src/components/flow/flowComponentsUtil.tsx";
import { FlowGraph } from "src/components/flow/graph/FlowGraph.tsx";
import { ArgoCDFlowNodeDetails } from "src/components/flownodedetails/ArgoCDFlowNodeDetails.tsx";
import { FlowNodeHistory } from "src/components/flownodedetails/history/FlowNodeHistory.tsx";
import { PreviewEnvFlowNodeDetails } from "src/components/flownodedetails/PreviewEnvFlowNodeDetails.tsx";
import { Header } from "src/components/header/Header.tsx";
import { FlowNodeDetailsNavHeader } from "src/components/header/NavHeader.tsx";
import { LoadIcon } from "src/components/icons/LoadIcon.tsx";
import { flowDefaultStepName, flowDefaultTriggerName } from "src/data/data.ts";
import type { Flow } from "src/data/types/flowTypes.ts";
import { StepSources } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import { localState } from "src/localState.ts";
import { FlowsContext, WorkflowsContext } from "src/providers/contexts.ts";
import {
  getRequiredParam,
  getTriggerRouteParam,
  isTriggerRouteForPrFlow,
  routes,
} from "src/routes.ts";
import { getTriggerDisplayName } from "src/utils/flowUtil.ts";
import {
  doesWorkflowExecuteNode,
  doesWorkflowExecuteTriggerNode,
  TRIGGER_NODE_NAME,
  workflowCompareFn,
} from "src/utils/workflowUtil.ts";

function FlowNodeDetails(): JSX.Element {
  const routerParams = useParams();
  const repoOrg = getRequiredParam(routerParams, "repoOrg");
  const repoName = getRequiredParam(routerParams, "repoName");
  const triggerRoute = getTriggerRouteParam(routerParams);
  const nodeName = getRequiredParam(routerParams, "nodeName");
  const { selectedWorkflow } = routerParams;

  const flowNodeBaseUrl = `${routes.flows}/${repoOrg}/${repoName}/${triggerRoute}/${nodeName}`;
  const isPrFlow = isTriggerRouteForPrFlow(triggerRoute);
  return (
    <>
      <Header />
      <FlowNodeDetailsItem
        repoOrg={repoOrg}
        repoName={repoName}
        isPrFlow={isPrFlow}
        flowNodeBaseUrl={flowNodeBaseUrl}
        selectedWorkflow={selectedWorkflow}
        nodeName={nodeName}
      />
    </>
  );
}

interface FlowNodeDetailsItemProps {
  repoOrg: string;
  repoName: string;
  isPrFlow: boolean;
  flowNodeBaseUrl: string;
  selectedWorkflow?: string;
  nodeName: string;
}
function FlowNodeDetailsItem({
  repoOrg,
  repoName,
  isPrFlow,
  flowNodeBaseUrl,
  selectedWorkflow,
  nodeName,
}: FlowNodeDetailsItemProps): JSX.Element {
  const flows = useContext(FlowsContext);
  const allWorkflows = useContext(WorkflowsContext);
  if (flows == null || allWorkflows == null) {
    return (
      <>
        <FlowNodeDetailsNavHeader
          repoOrg={repoOrg}
          repoName={repoName}
          isPrFlow={isPrFlow}
          nodeName={nodeName}
        />
        <LoadIcon />
      </>
    );
  }
  const pushPrFlows = flows.get(`${repoOrg}/${repoName}`);
  if (pushPrFlows == null) {
    localState.deleteRecentRepo(repoOrg, repoName);
    return (
      <>
        <FlowNodeDetailsNavHeader
          repoOrg={repoOrg}
          repoName={repoName}
          isPrFlow={isPrFlow}
          nodeName={nodeName}
        />
        <p>
          There are no flows in repo{" "}
          <strong>
            {repoOrg}/{repoName}
          </strong>
          . Would you like to create one?
        </p>
      </>
    );
  }
  let flow;
  if (isPrFlow) {
    flow = pushPrFlows.prFlow;
  } else {
    flow = pushPrFlows.pushFlow;
  }
  if (flow == null) {
    localState.deleteRecentRepo(repoOrg, repoName);
    const triggerDisplayName = getTriggerDisplayName(isPrFlow);
    return (
      <>
        <FlowNodeDetailsNavHeader
          repoOrg={repoOrg}
          repoName={repoName}
          isPrFlow={isPrFlow}
          nodeName={nodeName}
        />
        <p>
          There is no <strong>{triggerDisplayName}</strong> flow in repo{" "}
          <strong>
            {repoOrg}/{repoName}
          </strong>
          . Would you like to create one?
        </p>
      </>
    );
  }
  localState.addRecentRepo(repoOrg, repoName);

  const { name: flowName } = flow.metadata;
  const workflows = allWorkflows.get(repoOrg)?.get(flowName);
  return (
    <FlowNodeWorkflowDetails
      repoOrg={repoOrg}
      repoName={repoName}
      nodeName={nodeName}
      isPrFlow={isPrFlow}
      flowNodeBaseUrl={flowNodeBaseUrl}
      selectedWorkflow={selectedWorkflow}
      flow={flow}
      workflows={workflows}
    />
  );
}

interface FlowNodeWorkflowDetailsProps {
  repoOrg: string;
  repoName: string;
  nodeName: string;
  isPrFlow: boolean;
  flowNodeBaseUrl: string;
  selectedWorkflow?: string;
  flow: Flow;
  workflows: Map<string, Workflow> | undefined;
}
function FlowNodeWorkflowDetails({
  repoOrg,
  repoName,
  nodeName,
  isPrFlow,
  flowNodeBaseUrl,
  selectedWorkflow,
  flow,
  workflows,
}: FlowNodeWorkflowDetailsProps): JSX.Element {
  const trigger = flow.spec.triggers.find(
    (trigger) => flowDefaultTriggerName(trigger) === nodeName,
  );
  const sortedWorkflows = useMemo(() => {
    if (workflows == null) {
      return [];
    }
    return Array.from(workflows.values())
      .filter((workflow) => {
        if (trigger != null) {
          return doesWorkflowExecuteTriggerNode(workflow);
        }
        return doesWorkflowExecuteNode(workflow, nodeName);
      })
      .sort(workflowCompareFn);
  }, [workflows, nodeName, trigger]);
  const { isGiteaFlow } = flow.memo;
  if (trigger != null) {
    const triggerNode = getFlowTriggerNode(
      repoOrg,
      repoName,
      trigger,
      isPrFlow,
      isGiteaFlow,
      sortedWorkflows,
    );
    return (
      <>
        <FlowNodeDetailsNavHeader
          repoOrg={repoOrg}
          repoName={repoName}
          isPrFlow={isPrFlow}
          isGiteaFlow={isGiteaFlow}
          nodeName={nodeName}
        />
        <FlowGraph flowNodes={[triggerNode]} flowEdges={[]} />
        <FlowNodeHistory
          isPrFlow={isPrFlow}
          isGiteaFlow={isGiteaFlow}
          flowNodeBaseUrl={flowNodeBaseUrl}
          repoOrg={repoOrg}
          workflows={sortedWorkflows}
          selectedWorkflow={selectedWorkflow}
          nodeName={TRIGGER_NODE_NAME}
        />
      </>
    );
  }
  const step = flow.spec.steps.find(
    (step) => flowDefaultStepName(step) === nodeName,
  );
  if (step != null) {
    const stepNode = getFlowStepNode(
      repoOrg,
      repoName,
      step,
      isPrFlow,
      isGiteaFlow,
      sortedWorkflows,
    );
    if (step.stepSource === StepSources.ArgoCD) {
      return (
        <ArgoCDFlowNodeDetails
          repoOrg={repoOrg}
          repoName={repoName}
          nodeName={nodeName}
          isPrFlow={isPrFlow}
          isGiteaFlow={isGiteaFlow}
          flowNodeBaseUrl={flowNodeBaseUrl}
          selectedWorkflow={selectedWorkflow}
          stepNode={stepNode}
          sortedWorkflows={sortedWorkflows}
          argoCdStep={step}
        />
      );
    }
    if (step.stepSource === StepSources.PreviewEnv) {
      return (
        <PreviewEnvFlowNodeDetails
          repoOrg={repoOrg}
          repoName={repoName}
          nodeName={nodeName}
          isPrFlow={isPrFlow}
          isGiteaFlow={isGiteaFlow}
          flowNodeBaseUrl={flowNodeBaseUrl}
          selectedWorkflow={selectedWorkflow}
          stepNode={stepNode}
          sortedWorkflows={sortedWorkflows}
          previewEnvStep={step}
        />
      );
    }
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
  const triggerDisplayName = getTriggerDisplayName(isPrFlow);
  return (
    <>
      <FlowNodeDetailsNavHeader
        repoOrg={repoOrg}
        repoName={repoName}
        isPrFlow={isPrFlow}
        isGiteaFlow={isGiteaFlow}
        nodeName={nodeName}
      />
      <p>
        Did not find <strong>{nodeName}</strong> in{" "}
        <strong>{triggerDisplayName}</strong> flow in repo{" "}
        <strong>
          {repoOrg}/{repoName}
        </strong>
      </p>
    </>
  );
}

export { FlowNodeDetails };
