import type { Dispatch, SetStateAction } from "react";
import { createContext } from "react";

import type { Application } from "src/data/types/applicationTypes.ts";
import type { PushPrFlows } from "src/data/types/flowTypes.ts";
import type { Pod } from "src/data/types/podTypes.ts";
import type { Rollout } from "src/data/types/rolloutTypes.ts";
import type { WebError } from "src/data/types/webErrorTypes.ts";
import type { Workflow } from "src/data/types/workflowTypes.ts";
import type { TimestampFormat } from "src/localState.ts";
import { localState } from "src/localState.ts";
import { flowWebSocket } from "src/providers/flowWebSocket.ts";

const FlowWebSocketContext = createContext(flowWebSocket);
const WebSocketCloseEventContext = createContext(null as CloseEvent | null);

const initialTimestampFormat = localState.getTimestampFormat();
const TimestampFormatContext = createContext(initialTimestampFormat);
const SetTimestampFormatContext = createContext<
  Dispatch<SetStateAction<TimestampFormat>>
>(() => {
  // Use no-op as the default, which is not expected to actually be called
});

const FlowsContext = createContext(null as Map<string, PushPrFlows> | null);

const ApplicationsContext = createContext(
  null as Map<string, Map<string, Application>> | null,
);

const RolloutsContext = createContext(
  null as Map<string, Map<string, Rollout>> | null,
);

const WorkflowsContext = createContext(
  null as Map<string, Map<string, Map<string, Workflow>>> | null,
);

const PodsContext = createContext(null as Map<string, Map<string, Pod>> | null);

const ContainerLogsContext = createContext(
  null as Map<string, Map<string, Map<string, Set<string>>>> | null,
);

const WebErrorsContext = createContext(null as WebError[] | null);

export {
  ApplicationsContext,
  ContainerLogsContext,
  FlowsContext,
  FlowWebSocketContext,
  initialTimestampFormat,
  PodsContext,
  RolloutsContext,
  SetTimestampFormatContext,
  TimestampFormatContext,
  WebErrorsContext,
  WebSocketCloseEventContext,
  WorkflowsContext,
};
