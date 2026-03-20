import { StateGraphArgs } from "@langchain/langgraph";
import { AgentState, Base64Image } from "@vision-scientist/types";

/**
 * Defines the LangGraph State channels.
 * We tell LangGraph how to manage the state at each step (e.g., overriding or appending).
 */
export const graphState: StateGraphArgs<AgentState>["channels"] = {
  query: {
    value: (x: string, y: string) => y ?? x,
    default: () => "",
  },
  steps: {
    // Append new steps to the existing array
    value: (x: string[], y: string[]) => x.concat(y ?? []),
    default: () => [],
  },
  retrievedPages: {
    // We override retrieved pages on each retrieval step
    value: (x: Base64Image[], y: Base64Image[]) => y ?? x,
    default: () => [],
  },
  isRelevant: {
    value: (x: boolean, y: boolean) => y ?? x,
    default: () => false,
  },
  finalAnswer: {
    value: (x: string | null, y: string | null) => y ?? x,
    default: () => null,
  },
};
