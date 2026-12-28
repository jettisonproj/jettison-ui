import type { JSX } from "react";

import styles from "src/components/flow/graph/nodes/FlowGraphNode.module.css";
import { FlowGraphNode } from "src/components/flow/graph/nodes/FlowGraphNode.tsx";
import type { WorkflowGraphNodeProps } from "src/components/flow/history/selected/nodes/workflowGraphNodeBase.ts";
import { TemplateNames } from "src/data/types/workflowTypes.ts";
import {
  BUILD_DISPLAY_NAME,
  CREATE_PR_DISPLAY_NAME,
  PUBLISH_DISPLAY_NAME,
} from "src/utils/flowUtil.ts";
import { getDisplayRepoPath } from "src/utils/gitUtil.ts";
import {
  getNodeResourcePath,
  getNodeTriggerDisplayName,
} from "src/utils/workflowUtil.ts";

function WorkflowGraphNode({
  node,
  workflowBaseUrl,
  isSelected,
}: WorkflowGraphNodeProps): JSX.Element {
  const { template } = node.memo;
  const className = isSelected
    ? styles.nodeRowHeaderSelected
    : styles.nodeRowHeaderOnly;
  switch (template) {
    case TemplateNames.GiteaStatusStart: {
      const triggerDisplayName = getNodeTriggerDisplayName(
        node.inputs?.parameters,
        // WorkflowGraphNodes are memoized. It is safe to access the memo value here
        node.memo.templateParameterMap,
      );
      return (
        <FlowGraphNode
          headerClass={className}
          headerLink={`${workflowBaseUrl}?node=${node.displayName}`}
          titleIcon={`nf nf-linux-gitea ${styles.githubIcon}`}
          titleText={triggerDisplayName}
        />
      );
    }
    case TemplateNames.GitHubCheckStart: {
      const triggerDisplayName = getNodeTriggerDisplayName(
        node.inputs?.parameters,
        // WorkflowGraphNodes are memoized. It is safe to access the memo value here
        node.memo.templateParameterMap,
      );
      return (
        <FlowGraphNode
          headerClass={className}
          headerLink={`${workflowBaseUrl}?node=${node.displayName}`}
          titleIcon={`nf nf-fa-github ${styles.githubIcon}`}
          titleText={triggerDisplayName}
        />
      );
    }
    case TemplateNames.DockerBuildTest: {
      return (
        <FlowGraphNode
          headerClass={className}
          headerLink={`${workflowBaseUrl}?node=${node.displayName}`}
          titleIcon={`nf nf-fa-docker ${styles.dockerIcon}`}
          titleText={BUILD_DISPLAY_NAME}
        />
      );
    }
    case TemplateNames.DockerBuildTestPublish: {
      return (
        <FlowGraphNode
          headerClass={className}
          headerLink={`${workflowBaseUrl}?node=${node.displayName}`}
          titleIcon={`nf nf-fa-docker ${styles.dockerIcon}`}
          titleText={PUBLISH_DISPLAY_NAME}
        />
      );
    }
    case TemplateNames.ArgoCD:
    case TemplateNames.ArgoCDGitea:
    case TemplateNames.ArgoCDGitHub: {
      const resourcePath = getNodeResourcePath(
        node.inputs?.parameters,
        // WorkflowGraphNodes are memoized. It is safe to access the memo value here
        node.memo.templateParameterMap,
      );
      return (
        <FlowGraphNode
          headerClass={className}
          headerLink={`${workflowBaseUrl}?node=${node.displayName}`}
          titleIcon={`nf nf-md-kubernetes ${styles.k8sIcon}`}
          titleText={getDisplayRepoPath(resourcePath, resourcePath)}
        />
      );
    }
    case TemplateNames.CreatePR:
    case TemplateNames.GiteaCreatePR:
    case TemplateNames.GitHubCreatePR: {
      return (
        <FlowGraphNode
          headerClass={className}
          headerLink={`${workflowBaseUrl}?node=${node.displayName}`}
          titleIcon={`nf nf-md-source_pull ${styles.createPrIcon}`}
          titleText={CREATE_PR_DISPLAY_NAME}
        />
      );
    }
    case TemplateNames.GiteaStatusComplete:
    case TemplateNames.GitHubCheckComplete: {
      throw new WorkflowGraphNodeError(
        `invalid template to render: ${TemplateNames.GitHubCheckComplete}`,
      );
    }
    default: {
      template satisfies never;
      console.log("invalid template name in workflow graph");
      console.log(template);
      throw new WorkflowGraphNodeError(
        "invalid template name in workflow graph",
      );
    }
  }
}

class WorkflowGraphNodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export { WorkflowGraphNode };
