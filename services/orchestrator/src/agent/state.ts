import { Annotation } from "@langchain/langgraph";
import { Base64Image } from "@multimodal-pdf/types";

/**
 * Defines the LangGraph State using the new Annotation API.
 */
export const AgentStateAnnotation = Annotation.Root({
  /** The original user intent */
  query: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "",
  }),
  
  /** An array of research steps taken */
  steps: Annotation<string[]>({
    reducer: (x, y) => x.concat(y ?? []),
    default: () => [],
  }),
  
  /** An array of base64 images/metadata from ColPali */
  retrievedPages: Annotation<Base64Image[]>({
    reducer: (x, y) => y ?? x,
    default: () => [],
  }),
  
  /** A boolean flag from the Grader node determining relevance */
  isRelevant: Annotation<boolean>({
    reducer: (x, y) => y ?? x,
    default: () => false,
  }),
  
  /** The synthesized final response */
  finalAnswer: Annotation<string | null>({
    reducer: (x, y) => y ?? x,
    default: () => null,
  }),
});

/**
 * Type derived from the Annotation for use in node functions.
 */
export type AgentState = typeof AgentStateAnnotation.State;
