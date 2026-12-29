import type { JSX } from "react";
import { Link } from "react-router";

import { CommitMessage } from "src/components/commitmessage/CommitMessage.tsx";
import { ElapsedTime } from "src/components/elapsedtime/ElapsedTime.tsx";
import { FlowHistoryGrid } from "src/components/flow/history/FlowHistoryGrid.tsx";
import styles from "src/components/flow/history/FlowHistoryItem.module.css";
import { FlowHistoryStatusBadge } from "src/components/flow/history/FlowHistoryStatusBadge.tsx";
import { SelectedHistoryItem } from "src/components/flow/history/selected/SelectedHistoryItem.tsx";
import { Timestamp } from "src/components/timestamp/Timestamp.tsx";
import type { Step } from "src/data/types/flowTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import {
  getRepoAuthorLink,
  getRepoCommitLink,
  getRepoTreeLink,
  trimBranchPrefix,
} from "src/utils/gitUtil.ts";
import {
  getWorkflowRepo,
  getWorkflowRevision,
  getWorkflowRevisionAuthor,
  getWorkflowRevisionRef,
  getWorkflowRevisionTitle,
  getWorkflowUiUrl,
} from "src/utils/workflowUtil.ts";

interface FlowHistoryItemProps {
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  flowSteps: Step[];
  repoOrg: string;
  workflow: Workflow;
  flowBaseUrl: string;
  isSelected: boolean;
  selectedNodeName: string;
}
function FlowHistoryItem({
  isPrFlow,
  isGiteaFlow,
  flowSteps,
  repoOrg,
  workflow,
  flowBaseUrl,
  isSelected,
  selectedNodeName,
}: FlowHistoryItemProps): JSX.Element {
  const workflowBaseUrl = `${flowBaseUrl}/workflows/${workflow.metadata.name}`;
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
      <FlowHistoryGrid
        flowSteps={flowSteps}
        workflow={workflow}
        workflowBaseUrl={workflowBaseUrl}
        isSelected={isSelected}
        selectedNodeName={selectedNodeName}
      />
      <FlowHistoryDetails
        workflow={workflow}
        flowBaseUrl={flowBaseUrl}
        isSelected={isSelected}
      />
      {isSelected && (
        <SelectedHistoryItem
          flowSteps={flowSteps}
          workflow={workflow}
          workflowBaseUrl={workflowBaseUrl}
        />
      )}
    </div>
  );
}

interface FlowHistoryTitleProps {
  isPrFlow: boolean;
  isGiteaFlow: boolean;
  workflow: Workflow;
  repoOrg: string;
  isSelected: boolean;
}
function FlowHistoryTitle({
  isPrFlow,
  isGiteaFlow,
  workflow,
  repoOrg,
  isSelected,
}: FlowHistoryTitleProps): JSX.Element {
  return (
    <div className={styles.historyTitle}>
      <div className={styles.historyTitleHeading}>
        <FlowHistoryStatusBadge
          isPrFlow={isPrFlow}
          isGiteaFlow={isGiteaFlow}
          workflow={workflow}
          className={styles.historyItemBadge}
        />
        <FlowHistoryMessage isGiteaFlow={isGiteaFlow} workflow={workflow} />
      </div>
      <FlowHistoryMenu
        workflow={workflow}
        repoOrg={repoOrg}
        isSelected={isSelected}
      />
    </div>
  );
}

interface FlowHistoryMessageProps {
  isGiteaFlow: boolean;
  workflow: Workflow;
}
function FlowHistoryMessage({
  isGiteaFlow,
  workflow,
}: FlowHistoryMessageProps): JSX.Element {
  const { parameterMap } = workflow.memo;
  const commit = getWorkflowRevision(parameterMap);
  const repoUrl = getWorkflowRepo(parameterMap);
  const commitLink = getRepoCommitLink(repoUrl, commit, isGiteaFlow);
  const title = getWorkflowRevisionTitle(parameterMap);

  return (
    <CommitMessage
      isGiteaFlow={isGiteaFlow}
      commitLink={commitLink}
      title={title}
      repoUrl={repoUrl}
    />
  );
}

interface FlowHistoryMenuProps {
  workflow: Workflow;
  repoOrg: string;
  isSelected: boolean;
}
function FlowHistoryMenu({
  workflow,
  repoOrg,
  isSelected,
}: FlowHistoryMenuProps): JSX.Element {
  const { name: workflowName } = workflow.metadata;
  // The repoOrg and namespace are expected to match
  const namespace = repoOrg;
  const historyMenuIconClassName = isSelected
    ? styles.historyMenuIconSelected
    : styles.historyMenuIcon;
  return (
    <>
      <button
        popoverTarget={workflowName}
        className={`nf nf-fa-ellipsis ${historyMenuIconClassName}`}
      />
      <div id={workflowName} className={styles.historyMenu} popover="auto">
        <div className={styles.historyMenuItems}>
          <a
            className={styles.historyMenuItem}
            href={`/api/v1/namespaces/${namespace}/workflows/${workflowName}`}
            target="_blank"
            rel="noreferrer"
          >
            <i
              className={`nf nf-fa-file_text_o ${styles.historyMenuItemIcon}`}
            />{" "}
            View Workflow YAML
          </a>
          <a
            className={styles.historyMenuItem}
            href={getWorkflowUiUrl(repoOrg, workflowName)}
            target="_blank"
            rel="noreferrer"
          >
            <i
              className={`nf nf-fa-external_link ${styles.historyMenuItemIcon}`}
            />{" "}
            View in Workflow UI
          </a>
        </div>
      </div>
    </>
  );
}

interface FlowHistorySubtitleProps {
  isGiteaFlow: boolean;
  workflow: Workflow;
}
function FlowHistorySubtitle({
  isGiteaFlow,
  workflow,
}: FlowHistorySubtitleProps): JSX.Element {
  return (
    <div className={styles.historySubtitle}>
      <FlowHistoryAuthor isGiteaFlow={isGiteaFlow} workflow={workflow} />
      <FlowHistoryTimestamp workflow={workflow} />
      <FlowHistoryDuration workflow={workflow} />
      <FlowHistoryBranch isGiteaFlow={isGiteaFlow} workflow={workflow} />
    </div>
  );
}

function FlowHistoryAuthor({
  isGiteaFlow,
  workflow,
}: FlowHistorySubtitleProps): JSX.Element {
  const { parameterMap } = workflow.memo;
  const author = getWorkflowRevisionAuthor(parameterMap);
  const repoUrl = getWorkflowRepo(parameterMap);
  const revisionRef = getWorkflowRevisionRef(parameterMap);
  const branch = trimBranchPrefix(revisionRef);
  const authorLink = getRepoAuthorLink(repoUrl, branch, author, isGiteaFlow);
  return (
    <a
      href={authorLink}
      target="_blank"
      rel="noreferrer"
      className={styles.historySubtitleLink}
    >
      <i className="nf nf-fa-user_o" />
      <span className={styles.historySubtitleText}>{author}</span>
    </a>
  );
}

interface FlowHistoryFieldProps {
  workflow: Workflow;
}

function FlowHistoryTimestamp({
  workflow,
}: FlowHistoryFieldProps): JSX.Element | null {
  const { duration, startedAt } = workflow.memo;
  if (duration == null || startedAt == null) {
    // Hide if in progress (e.g. FlowHistoryDuration is active)
    return null;
  }
  return (
    <div className={styles.historySubtitleLink}>
      <i className="nf nf-fa-calendar_o" />
      <Timestamp date={startedAt} className={styles.historySubtitleText} />
    </div>
  );
}

function FlowHistoryDuration({ workflow }: FlowHistoryFieldProps): JSX.Element {
  const { duration, startedAt } = workflow.memo;
  return (
    <div className={styles.historySubtitleItem}>
      <i className="nf nf-fa-clock" />
      <span className={styles.historySubtitleText}>
        <FlowHistoryDurationText duration={duration} startedAt={startedAt} />
      </span>
    </div>
  );
}

interface FlowHistoryDurationTextProps {
  duration?: string;
  startedAt?: Date;
}
function FlowHistoryDurationText({
  duration,
  startedAt,
}: FlowHistoryDurationTextProps): JSX.Element | string {
  if (duration != null) {
    return duration;
  }
  if (startedAt != null) {
    return <ElapsedTime startedAt={startedAt} />;
  }
  return "-";
}

function FlowHistoryBranch({
  isGiteaFlow,
  workflow,
}: FlowHistorySubtitleProps): JSX.Element {
  const { parameterMap } = workflow.memo;
  const revisionRef = getWorkflowRevisionRef(parameterMap);
  const branch = trimBranchPrefix(revisionRef);
  const repoUrl = getWorkflowRepo(parameterMap);
  const branchLink = getRepoTreeLink(repoUrl, isGiteaFlow, branch);
  return (
    <a
      href={branchLink}
      target="_blank"
      rel="noreferrer"
      className={styles.historySubtitleLink}
    >
      <i className="nf nf-fa-code_branch" />
      <span className={styles.historySubtitleText}>{branch}</span>
    </a>
  );
}

interface FlowHistoryDetailsProps {
  workflow: Workflow;
  flowBaseUrl: string;
  isSelected: boolean;
}
function FlowHistoryDetails({
  workflow,
  flowBaseUrl,
  isSelected,
}: FlowHistoryDetailsProps): JSX.Element {
  let detailsUrl;
  let detailsIcon;
  if (isSelected) {
    detailsUrl = flowBaseUrl;
    detailsIcon = "nf nf-fa-chevron_down";
  } else {
    detailsUrl = `${flowBaseUrl}/workflows/${workflow.metadata.name}`;
    detailsIcon = "nf nf-fa-chevron_right";
  }

  return (
    <div className={styles.historyDetails}>
      <Link to={detailsUrl} className={styles.historySubtitleLink}>
        <i className={detailsIcon} />
        <span className={styles.historySubtitleText}>See Details</span>
      </Link>
    </div>
  );
}

interface FlowHistoryActivePrWorkflowsProps {
  prFlowLink: string;
  numActivePrWorkflows: number;
}
function FlowHistoryActivePrWorkflows({
  prFlowLink,
  numActivePrWorkflows,
}: FlowHistoryActivePrWorkflowsProps): JSX.Element | null {
  if (numActivePrWorkflows <= 0) {
    return null;
  }
  return (
    <Link to={prFlowLink} className={styles.historySubtitleLink}>
      <i className="nf nf-md-source_pull" />
      <span className={styles.historySubtitlePrText}>
        {numActivePrWorkflows}
      </span>
    </Link>
  );
}

export {
  FlowHistoryActivePrWorkflows,
  FlowHistoryAuthor,
  FlowHistoryBranch,
  FlowHistoryDetails,
  FlowHistoryDuration,
  FlowHistoryItem,
  FlowHistoryMessage,
  FlowHistorySubtitle,
  FlowHistoryTimestamp,
  FlowHistoryTitle,
};
