import type { NamespacedResource } from "src/data/types/baseResourceTypes.ts";
import { ResourceKinds } from "src/data/types/baseResourceTypes.ts";

interface Flow extends NamespacedResource {
  kind: typeof ResourceKinds.Flow;
  spec: FlowSpec;
  // The memo field is not actually sent by the server
  // It contains memoized data computed in the client
  memo: FlowMemo;
}

interface FlowSpec {
  steps: Step[];
  triggers: Trigger[];
}

// These values are not sent by the server, but instead
// computed / derived on the client
interface FlowMemo {
  trigger: Trigger;
  isPrFlow: boolean;
  isGiteaFlow: boolean;
}

const StepSources = {
  DockerBuild: "DockerBuild",
  ArgoCD: "ArgoCD",
  GitHubCreatePR: "GitHubCreatePR",
  PreviewEnv: "PreviewEnv",
} as const;
type StepSource = (typeof StepSources)[keyof typeof StepSources];

interface BaseStep {
  stepName?: string;
  stepSource: StepSource;
  dependsOn?: string[];
}

interface DockerBuildStep extends BaseStep {
  stepSource: typeof StepSources.DockerBuild;
  dockerfilePath?: string;
  dockerContextDir?: string;
}

interface ArgoCDStep extends BaseStep {
  stepSource: typeof StepSources.ArgoCD;
  repoUrl: string;
  repoPath: string;
  baseRef?: string;
  pauseReason?: string;
}

interface GitHubCreatePRStep extends BaseStep {
  stepSource: typeof StepSources.GitHubCreatePR;
  repoUrl: string;
  baseRef?: string;
  filePaths: string[];
}

interface PreviewEnvStep extends BaseStep {
  stepSource: typeof StepSources.PreviewEnv;
  repoUrl: string;
  repoPath: string;
  baseRef?: string;
}

type Step = DockerBuildStep | ArgoCDStep | GitHubCreatePRStep | PreviewEnvStep;

const TriggerSources = {
  GiteaPullRequest: "GiteaPullRequest",
  GiteaPush: "GiteaPush",
  GitHubPullRequest: "GitHubPullRequest",
  GitHubPush: "GitHubPush",
} as const;
type TriggerSource = (typeof TriggerSources)[keyof typeof TriggerSources];

interface BaseTrigger {
  triggerName?: string;
  triggerSource: TriggerSource;
}

interface GiteaPullRequestTrigger extends BaseTrigger {
  triggerSource: typeof TriggerSources.GiteaPullRequest;
  repoUrl: string;
  baseRef?: string;
  pullRequestEvents?: string[];
}

interface GiteaPushTrigger extends BaseTrigger {
  triggerSource: typeof TriggerSources.GiteaPush;
  repoUrl: string;
  baseRef?: string | undefined;
}

interface GitHubPullRequestTrigger extends BaseTrigger {
  triggerSource: typeof TriggerSources.GitHubPullRequest;
  repoUrl: string;
  baseRef?: string;
  pullRequestEvents?: string[];
}

interface GitHubPushTrigger extends BaseTrigger {
  triggerSource: typeof TriggerSources.GitHubPush;
  repoUrl: string;
  baseRef?: string | undefined;
}

type Trigger =
  | GiteaPullRequestTrigger
  | GiteaPushTrigger
  | GitHubPullRequestTrigger
  | GitHubPushTrigger;

interface PushPrFlows {
  pushFlow?: Flow;
  prFlow?: Flow;
}

export type {
  ArgoCDStep,
  DockerBuildStep,
  Flow,
  GiteaPullRequestTrigger,
  GiteaPushTrigger,
  GitHubCreatePRStep,
  GitHubPullRequestTrigger,
  GitHubPushTrigger,
  PreviewEnvStep,
  PushPrFlows,
  Step,
  Trigger,
};

export { StepSources, TriggerSources };
export type { StepSource, TriggerSource };
