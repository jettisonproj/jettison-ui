import type { Application } from "src/data/types/applicationTypes.ts";
import { ResourceKinds } from "src/data/types/baseResourceTypes.ts";
import type { ContainerLog } from "src/data/types/containerLogTypes.ts";
import type { Flow, PushPrFlows } from "src/data/types/flowTypes.ts";
import type { Pod } from "src/data/types/podTypes.ts";
import type { Resource, ResourceList } from "src/data/types/resourceTypes.ts";
import type { Rollout } from "src/data/types/rolloutTypes.ts";
import type { WebError } from "src/data/types/webErrorTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import type { TimestampFormat } from "src/localState.ts";
import {
  memoizeFlow,
  memoizeWorkflow,
} from "src/providers/resourceEventMemo.ts";
import { getRepoOrgNameForTrigger } from "src/utils/flowUtil.ts";
import { transformContainerLogLines } from "src/utils/containerLogUtil.ts";
import { appendGitSuffix } from "src/utils/gitUtil.ts";

const DELETE_EVENT_ANNOTATION =
  "workflows.jettisonproj.io/v1alpha1/watcher-event-type";
const SENSOR_NAME_LABEL = "events.argoproj.io/sensor";

let toastId = 1;

class ResourceEventHandler {
  #flowEvents: Flow[];
  #applicationEvents: Application[];
  #rolloutEvents: Rollout[];
  #workflowEvents: Workflow[];
  #podEvents: Pod[];
  #containerLogEvents: ContainerLog[];
  #webErrorEvents: WebError[];

  constructor(resourceList: ResourceList) {
    this.#flowEvents = [];
    this.#applicationEvents = [];
    this.#rolloutEvents = [];
    this.#workflowEvents = [];
    this.#podEvents = [];
    this.#containerLogEvents = [];
    this.#webErrorEvents = [];

    for (const resourceEvent of resourceList.items) {
      switch (resourceEvent.kind) {
        case ResourceKinds.Flow:
          this.#flowEvents.push(resourceEvent);
          continue;
        case ResourceKinds.Application:
          this.#applicationEvents.push(resourceEvent);
          continue;
        case ResourceKinds.Rollout:
          this.#rolloutEvents.push(resourceEvent);
          continue;
        case ResourceKinds.Workflow:
          this.#workflowEvents.push(resourceEvent);
          continue;
        case ResourceKinds.Pod:
          this.#podEvents.push(resourceEvent);
          continue;
        case ResourceKinds.ContainerLog:
          if (resourceEvent.spec.logLines.length > 0) {
            // Empty log lines signify the end of a log stream.
            // Skip these events as an optimization since no action
            // is needed and the connection remains open
            this.#containerLogEvents.push(resourceEvent);
          }
          continue;
        case ResourceKinds.WebError:
          this.#webErrorEvents.push(resourceEvent);
          resourceEvent.spec.toastId = toastId;
          toastId += 1;
          continue;
        default:
          resourceEvent satisfies never;
          console.log("unknown resource event");
          console.log(resourceEvent);
          throw new ResourceEventHandlerError("invalid resource event");
      }
    }
  }

  hasFlowEvents(): boolean {
    return this.#flowEvents.length > 0;
  }

  hasApplicationEvents(): boolean {
    return this.#applicationEvents.length > 0;
  }

  hasRolloutEvents(): boolean {
    return this.#rolloutEvents.length > 0;
  }

  hasWorkflowEvents(): boolean {
    return this.#workflowEvents.length > 0;
  }

  hasPodEvents(): boolean {
    return this.#podEvents.length > 0;
  }

  hasContainerLogEvents(): boolean {
    return this.#containerLogEvents.length > 0;
  }

  hasWebErrorEvents(): boolean {
    return this.#webErrorEvents.length > 0;
  }

  /**
   * Get the updated Map of flows.
   * Where Map is a mapping from "repoOrg/repoName" to PushPrFlows
   */
  getUpdatedFlows(
    flows: Map<string, PushPrFlows> | null,
  ): Map<string, PushPrFlows> {
    const newFlows = new Map(flows);
    const recreatedRepos = new Set();

    for (const flowEvent of this.#flowEvents) {
      memoizeFlow(flowEvent);
      const { trigger, isPrFlow } = flowEvent.memo;
      const repoOrgName = getRepoOrgNameForTrigger(trigger);
      const pushPrFlows = newFlows.get(repoOrgName);

      if (this.#isDeleteEvent(flowEvent)) {
        if (pushPrFlows == null) {
          // The repoOrgName does not exist. Skip deletion
          continue;
        }

        if (isPrFlow) {
          if (pushPrFlows.prFlow == null) {
            continue;
          } else if (pushPrFlows.pushFlow == null) {
            newFlows.delete(repoOrgName);
          } else {
            // Get the updated namespace map. Ensures it is recreated if needed
            let newPushPrFlows;
            if (recreatedRepos.has(repoOrgName)) {
              newPushPrFlows = pushPrFlows;
            } else {
              newPushPrFlows = { ...pushPrFlows };
              newFlows.set(repoOrgName, newPushPrFlows);
              recreatedRepos.add(repoOrgName);
            }
            delete newPushPrFlows.prFlow;
          }
        } else {
          if (pushPrFlows.pushFlow == null) {
            continue;
          } else if (pushPrFlows.prFlow == null) {
            newFlows.delete(repoOrgName);
          } else {
            // Get the updated namespace map. Ensures it is recreated if needed
            let newPushPrFlows;
            if (recreatedRepos.has(repoOrgName)) {
              newPushPrFlows = pushPrFlows;
            } else {
              newPushPrFlows = { ...pushPrFlows };
              newFlows.set(repoOrgName, newPushPrFlows);
              recreatedRepos.add(repoOrgName);
            }
            delete newPushPrFlows.pushFlow;
          }
        }
      } else {
        // Get the updated namespace map. Ensures it is recreated if needed
        let newPushPrFlows;
        if (pushPrFlows != null && recreatedRepos.has(repoOrgName)) {
          newPushPrFlows = pushPrFlows;
        } else {
          newPushPrFlows = { ...pushPrFlows };
          newFlows.set(repoOrgName, newPushPrFlows);
          recreatedRepos.add(repoOrgName);
        }

        if (isPrFlow) {
          newPushPrFlows.prFlow = flowEvent;
        } else {
          newPushPrFlows.pushFlow = flowEvent;
        }
      }
    }

    return newFlows;
  }

  /**
   * Get the updated Map of applications.
   * Where Map is a mapping from repo url to path to Application
   */
  getUpdatedApplications(
    applications: Map<string, Map<string, Application>> | null,
  ): Map<string, Map<string, Application>> {
    const newApplications = new Map(applications);
    const recreatedCloneUrls = new Set();

    for (const applicationEvent of this.#applicationEvents) {
      const { repoURL: repoUrl, path } = applicationEvent.spec.source;
      const cloneUrl = appendGitSuffix(repoUrl);
      // todo standardize on clone url or repo url
      const cloneUrlPaths = newApplications.get(cloneUrl);

      if (this.#isDeleteEvent(applicationEvent)) {
        if (cloneUrlPaths == null) {
          // The cloneUrl does not exist. Skip deletion
          continue;
        }
        const application = cloneUrlPaths.get(path);
        if (application == null) {
          // The application does not exist. Skip deletion
          continue;
        }

        if (cloneUrlPaths.size === 1) {
          // the cloneUrl can be removed since it is the last entry
          newApplications.delete(cloneUrl);
        } else {
          // Get the updated cloneUrlPaths map. Ensures it is recreated if needed
          let newCloneUrlPaths;
          if (recreatedCloneUrls.has(cloneUrl)) {
            newCloneUrlPaths = cloneUrlPaths;
          } else {
            newCloneUrlPaths = new Map(cloneUrlPaths);
            newApplications.set(cloneUrl, newCloneUrlPaths);
            recreatedCloneUrls.add(cloneUrl);
          }

          newCloneUrlPaths.delete(path);
        }
      } else {
        // Get the updated cloneUrlPaths map. Ensures it is recreated if needed
        let newCloneUrlPaths;
        if (cloneUrlPaths != null && recreatedCloneUrls.has(cloneUrl)) {
          newCloneUrlPaths = cloneUrlPaths;
        } else {
          newCloneUrlPaths = new Map(cloneUrlPaths);
          newApplications.set(cloneUrl, newCloneUrlPaths);
          recreatedCloneUrls.add(cloneUrl);
        }

        newCloneUrlPaths.set(path, applicationEvent);
      }
    }

    return newApplications;
  }

  /**
   * Get the updated Map of resource T.
   * Where Map is a mapping from namespace to name to T
   */
  #getUpdatedResources<T extends Resource>(
    resources: Map<string, Map<string, T>> | null,
    resourceEvents: T[],
  ): Map<string, Map<string, T>> {
    const newResources = new Map(resources);
    const recreatedNamespaces = new Set();

    for (const resourceEvent of resourceEvents) {
      const { namespace, name } = resourceEvent.metadata;
      const namespaceResources = newResources.get(namespace);

      if (this.#isDeleteEvent(resourceEvent)) {
        if (namespaceResources == null) {
          // The namespace does not exist. Skip deletion
          continue;
        }

        const namespaceResource = namespaceResources.get(name);
        if (namespaceResource == null) {
          // The rollout does not exist. Skip deletion
          continue;
        }

        if (namespaceResources.size === 1) {
          // The namespace can be removed since it is the last entry
          newResources.delete(namespace);
        } else {
          // Get the updated namespace map. Ensures it is recreated if needed
          let newNamespaceResources;
          if (recreatedNamespaces.has(namespace)) {
            newNamespaceResources = namespaceResources;
          } else {
            newNamespaceResources = new Map(namespaceResources);
            newResources.set(namespace, newNamespaceResources);
            recreatedNamespaces.add(namespace);
          }

          newNamespaceResources.delete(name);
        }
      } else {
        // Get the updated namespace map. Ensures it is recreated if needed
        let newNamespaceResources;
        if (namespaceResources != null && recreatedNamespaces.has(namespace)) {
          newNamespaceResources = namespaceResources;
        } else {
          newNamespaceResources = new Map(namespaceResources);
          newResources.set(namespace, newNamespaceResources);
          recreatedNamespaces.add(namespace);
        }

        newNamespaceResources.set(name, resourceEvent);
      }
    }

    return newResources;
  }

  /**
   * Get the updated Map of rollouts.
   * Where Map is a mapping from namespace to name to Rollout
   */
  getUpdatedRollouts(
    rollouts: Map<string, Map<string, Rollout>> | null,
  ): Map<string, Map<string, Rollout>> {
    return this.#getUpdatedResources(rollouts, this.#rolloutEvents);
  }

  /**
   * Get the updated Map of workflows.
   * Where Map is a mapping from namespace to flowName to workflowName to Workflow
   */
  getUpdatedWorkflows(
    workflows: Map<string, Map<string, Map<string, Workflow>>> | null,
  ): Map<string, Map<string, Map<string, Workflow>>> {
    const newWorkflows = new Map(workflows);
    // Map from namespaces to set of flow names to track updates
    const recreatedNamespaceFlows = new Map();

    for (const workflowEvent of this.#workflowEvents) {
      const { namespace, name: workflowName } = workflowEvent.metadata;
      const flowName = this.#getFlowName(workflowEvent);
      if (flowName == null) {
        console.log("unable to get flow name for workflow. Skipping...");
        console.log(workflowEvent);
        continue;
      }
      const namespaceWorkflows = newWorkflows.get(namespace);

      if (this.#isDeleteEvent(workflowEvent)) {
        // Workflows are not typically deleted. The implementation
        // is likely not needed
        console.log("unhandled workflow delete event");
        console.log(workflowEvent);
      } else {
        // Get the updated namespace map. Ensures it is recreated if needed
        let newNamespaceWorkflows;
        let recreatedFlowNames;
        if (
          namespaceWorkflows != null &&
          recreatedNamespaceFlows.has(namespace)
        ) {
          newNamespaceWorkflows = namespaceWorkflows;
          recreatedFlowNames = recreatedNamespaceFlows.get(
            namespace,
          ) as Set<string>;
        } else {
          newNamespaceWorkflows = new Map(namespaceWorkflows);
          newWorkflows.set(namespace, newNamespaceWorkflows);
          recreatedFlowNames = new Set();
          recreatedNamespaceFlows.set(namespace, recreatedFlowNames);
        }

        const flowWorkflows = newNamespaceWorkflows.get(flowName);

        // Get the updated flowNames map. Ensures it is recreated if needed
        let newFlowWorkflows;
        if (flowWorkflows != null && recreatedFlowNames.has(flowName)) {
          newFlowWorkflows = flowWorkflows;
        } else {
          newFlowWorkflows = new Map(flowWorkflows);
          newNamespaceWorkflows.set(flowName, newFlowWorkflows);
          recreatedFlowNames.add(flowName);
        }

        memoizeWorkflow(workflowEvent);
        newFlowWorkflows.set(workflowName, workflowEvent);
      }
    }

    return newWorkflows;
  }

  /**
   * Get the updated Map of rollouts.
   * Where Map is a mapping from namespace to name to Rollout
   */
  getUpdatedPods(
    pods: Map<string, Map<string, Pod>> | null,
  ): Map<string, Map<string, Pod>> {
    return this.#getUpdatedResources(pods, this.#podEvents);
  }

  /**
   * Get the updated Map of container logs.
   * Where Map is a mapping from namespace to podName to containerName to Set of log lines
   *
   * A set is used to deduplicate logs in case the logs are requested multiple times
   */
  getUpdatedContainerLogs(
    containerLogs: Map<string, Map<string, Map<string, Set<string>>>> | null,
    timestampFormat: TimestampFormat,
  ): Map<string, Map<string, Map<string, Set<string>>>> {
    const newContainerLogs = new Map(containerLogs);
    // Map from namespaces to set of pod names to track updates
    const recreatedNamespacePods = new Map();

    for (const containerLogEvent of this.#containerLogEvents) {
      if (this.#isDeleteEvent(containerLogEvent)) {
        // Container logs are not typically deleted. The implementation
        // is likely not needed
        console.log("unhandled container log delete event");
        console.log(containerLogEvent);
      } else {
        const { namespace, name: podName } = containerLogEvent.metadata;
        const { containerName, logLines: rawLogLines } = containerLogEvent.spec;
        const logLines = transformContainerLogLines(
          rawLogLines,
          timestampFormat,
        );
        const namespacePods = newContainerLogs.get(namespace);

        // Get the updated namespace map. Ensures it is recreated if needed
        let newNamespacePods;
        let recreatedPodNames;
        if (namespacePods != null && recreatedNamespacePods.has(namespace)) {
          newNamespacePods = namespacePods;
          recreatedPodNames = recreatedNamespacePods.get(
            namespace,
          ) as Set<string>;
        } else {
          newNamespacePods = new Map(namespacePods);
          newContainerLogs.set(namespace, newNamespacePods);
          recreatedPodNames = new Set<string>();
          recreatedNamespacePods.set(namespace, recreatedPodNames);
        }

        const podContainers = newNamespacePods.get(podName);

        // Get the updated podNames map. Ensures it is recreated if needed
        let newPodContainers;
        if (podContainers != null && recreatedPodNames.has(podName)) {
          newPodContainers = podContainers;
        } else {
          newPodContainers = new Map(podContainers);
          newNamespacePods.set(podName, newPodContainers);
          recreatedPodNames.add(podName);
        }

        const existingLogLines = newPodContainers.get(containerName);
        if (existingLogLines == null) {
          newPodContainers.set(containerName, new Set(logLines));
        } else {
          let updatedLogLines = null;
          for (const logLine of logLines) {
            if (!existingLogLines.has(logLine)) {
              updatedLogLines ??= new Set(existingLogLines);
              updatedLogLines.add(logLine);
            }
          }

          if (updatedLogLines != null) {
            newPodContainers.set(containerName, updatedLogLines);
          }
        }
      }
    }
    return newContainerLogs;
  }

  getUpdatedWebErrors(webErrors: WebError[] | null): WebError[] {
    if (webErrors == null) {
      return this.#webErrorEvents;
    }
    return webErrors.concat(this.#webErrorEvents);
  }

  #isDeleteEvent(resourceEvent: Resource): boolean {
    const { annotations } = resourceEvent.metadata;
    return annotations?.[DELETE_EVENT_ANNOTATION] === "delete";
  }

  #getFlowName(workflow: Workflow): string | undefined {
    const { labels } = workflow.metadata;
    return labels?.[SENSOR_NAME_LABEL];
  }
}

class ResourceEventHandlerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export { ResourceEventHandler };
