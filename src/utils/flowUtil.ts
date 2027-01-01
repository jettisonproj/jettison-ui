import { flowDefaultStepName, flowDefaultTriggerName } from "src/data/data.ts";
import type {
  Flow,
  PushPrFlows,
  Step,
  Trigger,
} from "src/data/types/flowTypes.ts";
import { TriggerSources } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import { getTriggerRoute, routes } from "src/routes.ts";
import {
  getGiteaRepoOrgName,
  getGithubRepoOrgName,
} from "src/utils/gitUtil.ts";

const BUILD_DISPLAY_NAME = "BUILD";
const CREATE_PR_DISPLAY_NAME = "CREATE PR";
const PR_DISPLAY_NAME = "PR";
const PUSH_DISPLAY_NAME = "PUSH";
const PREVIEW_ENV_DISPLAY_NAME = "PREVIEW";

function getTriggerDisplayName(isPrFlow: boolean): string {
  if (isPrFlow) {
    return PR_DISPLAY_NAME;
  }
  return PUSH_DISPLAY_NAME;
}

function getTriggerDetailsLink(
  repoOrg: string,
  repoName: string,
  isPrFlow: boolean,
  trigger: Trigger,
): string {
  const triggerName = flowDefaultTriggerName(trigger);
  return getFlowNodeDetailsLink(repoOrg, repoName, isPrFlow, triggerName);
}

function getStepDetailsLink(
  repoOrg: string,
  repoName: string,
  isPrFlow: boolean,
  step: Step,
): string {
  const stepName = flowDefaultStepName(step);
  return getFlowNodeDetailsLink(repoOrg, repoName, isPrFlow, stepName);
}

function getFlowNodeDetailsLink(
  repoOrg: string,
  repoName: string,
  isPrFlow: boolean,
  nodeName: string,
): string {
  const triggerRoute = getTriggerRoute(isPrFlow);
  return `${routes.flows}/${repoOrg}/${repoName}/${triggerRoute}/${nodeName}`;
}

/* Get the trigger of the flow. Currently, exactly 1 trigger is expected */
function getFlowTrigger(flow: Flow): Trigger {
  const { triggers } = flow.spec;
  if (triggers.length !== 1) {
    throw new FlowUtilError(
      `expected 1 Flow trigger but got: ${triggers.length.toString()}`,
    );
  }
  const trigger = triggers[0];
  if (trigger == null) {
    throw new FlowUtilError(`expected Flow trigger but got empty trigger`);
  }
  return trigger;
}

/* Get whether the flow is a PR flow, based on the trigger type */
function isPullRequestTrigger(trigger: Trigger): boolean {
  switch (trigger.triggerSource) {
    case TriggerSources.GiteaPush:
    case TriggerSources.GitHubPush:
      return false;
    case TriggerSources.GiteaPullRequest:
    case TriggerSources.GitHubPullRequest:
      return true;
    default:
      trigger satisfies never;
      console.log("unknown trigger when checking for pull request trigger");
      console.log(trigger);
      throw new FlowUtilError(
        "invalid trigger when checking for pull request trigger",
      );
  }
}

/* Get whether the flow is a Gitea flow, based on the trigger type */
function isGiteaTrigger(trigger: Trigger): boolean {
  switch (trigger.triggerSource) {
    case TriggerSources.GiteaPullRequest:
    case TriggerSources.GiteaPush:
      return true;
    case TriggerSources.GitHubPush:
    case TriggerSources.GitHubPullRequest:
      return false;
    default:
      trigger satisfies never;
      console.log("unknown trigger when checking for Gitea trigger");
      console.log(trigger);
      throw new FlowUtilError(
        "invalid trigger when checking for Gitea trigger",
      );
  }
}

function getPushPrFlows(
  flows: Map<string, PushPrFlows> | null,
  repoOrgName: string,
): [Flow, Flow] | null {
  if (flows == null) {
    // The flows have not yet loaded
    return null;
  }

  const pushPrFlows = flows.get(repoOrgName);
  if (pushPrFlows == null) {
    throw new FlowUtilError(
      `Unexpected repo when looking up flows: ${repoOrgName}`,
    );
  }

  const pushFlow = pushPrFlows.pushFlow;
  const prFlow = pushPrFlows.prFlow;

  if (pushFlow == null) {
    throw new FlowUtilError(
      `Empty push flow when looking up repo: ${repoOrgName}`,
    );
  }

  if (prFlow == null) {
    throw new FlowUtilError(
      `Empty PR flow when looking up repo: ${repoOrgName}`,
    );
  }

  return [pushFlow, prFlow];
}

function getPushPrWorkflows(
  pushPrFlows: [Flow, Flow] | null,
  workflows: Map<string, Map<string, Map<string, Workflow>>> | null,
  repoOrg: string,
): [
  Map<string, Workflow> | null | undefined,
  Map<string, Workflow> | null | undefined,
] {
  if (pushPrFlows == null || workflows == null) {
    // The flows or workflows have not yet loaded
    return [null, null];
  }

  const [pushFlow, prFlow] = pushPrFlows;

  // The repoOrg and namespace are expected to match
  const repoOrgWorkflows = workflows.get(repoOrg);
  if (repoOrgWorkflows == null) {
    // There are no workflows
    return [undefined, undefined];
  }

  const pushWorkflows = repoOrgWorkflows.get(pushFlow.metadata.name);
  const prWorkflows = repoOrgWorkflows.get(prFlow.metadata.name);

  return [pushWorkflows, prWorkflows];
}

function getRepoOrgNameForTrigger(trigger: Trigger): string {
  switch (trigger.triggerSource) {
    case TriggerSources.GiteaPullRequest:
    case TriggerSources.GiteaPush:
      return getGiteaRepoOrgName(trigger.repoUrl);
    case TriggerSources.GitHubPullRequest:
    case TriggerSources.GitHubPush:
      return getGithubRepoOrgName(trigger.repoUrl);
    default:
      trigger satisfies never;
      console.log("unknown trigger when getting repo org and name");
      console.log(trigger);
      throw new FlowUtilError("invalid trigger when getting repo org and name");
  }
}

class FlowUtilError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export {
  BUILD_DISPLAY_NAME,
  CREATE_PR_DISPLAY_NAME,
  FlowUtilError,
  getFlowTrigger,
  getPushPrFlows,
  getPushPrWorkflows,
  getRepoOrgNameForTrigger,
  getStepDetailsLink,
  getTriggerDetailsLink,
  getTriggerDisplayName,
  isGiteaTrigger,
  isPullRequestTrigger,
  PR_DISPLAY_NAME,
  PREVIEW_ENV_DISPLAY_NAME,
  PUSH_DISPLAY_NAME,
};
