import { AgentState } from "@multimodal-pdf/types";
import { getLLM } from "../llm-factory";

const llm = getLLM(0);

export const plannerNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log("--- [NODE: PLANNER] Break down the query ---");

  // We are keeping it simple: just recording the plan step for now.
  // In a more advanced version, this could extract structured sub-queries.
  
  const stepMessage = `Planned approach for query: "${state.query}"`;
  
  return {
    steps: [stepMessage]
  };
};
