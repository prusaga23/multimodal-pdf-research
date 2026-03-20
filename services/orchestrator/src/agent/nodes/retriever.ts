import { AgentState } from "@vision-scientist/types";
import { VisionServiceRetriever } from "../../services/vision-retriever";

const retrieverService = new VisionServiceRetriever();

export const retrieverNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log("--- [NODE: RETRIEVER] Fetching visual documents ---");

  try {
    const pages = await retrieverService.search(state.query, 3);
    
    return {
      retrievedPages: pages,
      steps: [`Retrieved ${pages.length} pages from ColPali Vision Service.`]
    };
  } catch (error) {
    console.error("Retrieval failed:", error);
    return {
      retrievedPages: [],
      steps: ["Failed to retrieve pages."],
      isRelevant: false // Force it to stop or rewrite if it fails completely
    };
  }
};
