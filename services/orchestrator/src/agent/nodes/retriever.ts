import { AgentState } from "../state";
import { VisionServiceRetriever } from "../../services/vision-retriever";
import { MockDocumentRetriever } from "../../services/mock-retriever";

export const retrieverNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log("--- [NODE: RETRIEVER] Fetching visual documents ---");

  // Determine which retriever to use dynamically
  const retrieverService = process.env.MOCK_MODE === "true" 
    ? new MockDocumentRetriever() 
    : new VisionServiceRetriever();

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
