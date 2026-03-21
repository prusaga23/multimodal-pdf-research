import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentStateAnnotation, AgentState } from "./state";
import { plannerNode } from "./nodes/planner";
import { retrieverNode } from "./nodes/retriever";
import { graderNode } from "./nodes/grader";
import { synthesizerNode } from "./nodes/synthesizer";

/**
 * Conditional edge from grader:
 * If relevant, proceed to synthesis.
 */
const decideToSynthesize = (state: AgentState): string => {
  if (state.isRelevant) {
    return "synthesize";
  }
  return "end";
};

// Define the graph
const workflow = new StateGraph(AgentStateAnnotation)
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
