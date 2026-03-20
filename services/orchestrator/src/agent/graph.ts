import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentState } from "@vision-scientist/types";
import { graphState } from "./state";
import { plannerNode } from "./nodes/planner";
import { retrieverNode } from "./nodes/retriever";
import { graderNode } from "./nodes/grader";
import { synthesizerNode } from "./nodes/synthesizer";

/**
 * Conditional edge from grader:
 * If relevant, proceed to synthesis.
 * If not relevant, we could either loop back to rewrite the query or just end.
 * For this implementation, if not relevant, we stop and output that we couldn't find the answer.
 */
const decideToSynthesize = (state: AgentState): string => {
  if (state.isRelevant) {
    return "synthesize";
  }
  return "end";
};

// Define the graph
const workflow = new StateGraph<AgentState>({ channels: graphState })
  .addNode("planner", plannerNode)
  .addNode("retriever", retrieverNode)
  .addNode("grader", graderNode)
  .addNode("synthesizer", synthesizerNode)

  // Define edges
  .addEdge(START, "planner")
  .addEdge("planner", "retriever")
  .addEdge("retriever", "grader")
  .addConditionalEdges("grader", decideToSynthesize, {
    synthesize: "synthesizer",
    end: END,
  })
  .addEdge("synthesizer", END);

// Compile the graph
export const visionAgent = workflow.compile();
