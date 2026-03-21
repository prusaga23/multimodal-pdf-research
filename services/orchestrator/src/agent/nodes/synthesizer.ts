import { AgentState } from "../state";
import { getLLM } from "../llm-factory";
import { HumanMessage } from "@langchain/core/messages";

const llm = getLLM(0.2);

export const synthesizerNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log("--- [NODE: SYNTHESIZER] Generating final multimodal report ---");

  if (state.retrievedPages.length === 0) {
    return {
      finalAnswer: "I could not find any relevant documents to answer your question.",
      steps: ["Synthesis skipped due to lack of documents."]
    };
  }

  const content: any[] = [
    { type: "text", text: `You are a Senior AI Assistant analyzing visually rich documents (PDF pages).\n\nAnswer the user's query based ONLY on the provided images. Cite the page numbers when providing facts (e.g., "[Page 3]").\n\nQuery: ${state.query}` }
  ];

  for (const page of state.retrievedPages) {
    const base64Data = page.base64.split(",")[1] || page.base64;
    const pageNum = page.pageNumber ? `Page ${page.pageNumber}` : "Unknown Page";
    
    content.push({ type: "text", text: `--- Image Reference: ${pageNum} ---` });
    content.push({
      type: "image_url",
      image_url: {
        url: `data:image/jpeg;base64,${base64Data}`
      }
    });
  }

  // Wrap in a HumanMessage for compatibility
  const message = new HumanMessage({ content });
  const response = await llm.invoke([message]);

  return {
    finalAnswer: response.content.toString(),
    steps: ["Synthesizer generated the final answer."]
  };
};
