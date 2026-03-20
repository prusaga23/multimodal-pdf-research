import { AgentState } from "@vision-scientist/types";
import { ChatOpenAI } from "@langchain/openai";
import { env } from "../../config/env";
import { z } from "zod";

const llm = new ChatOpenAI({
  modelName: "gpt-4o",
  temperature: 0,
  openAIApiKey: env.OPENAI_API_KEY,
});

export const plannerNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log("--- [NODE: PLANNER] Break down the query ---");

  // We are keeping it simple: just recording the plan step for now.
  // In a more advanced version, this could extract structured sub-queries.
  
  const stepMessage = `Planned approach for query: "${state.query}"`;
  
  return {
    steps: [stepMessage]
  };
};
