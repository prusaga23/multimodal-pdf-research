import { AgentState } from "../state";
import { z } from "zod";
import { getLLM } from "../llm-factory";
import { HumanMessage } from "@langchain/core/messages";

const graderLLM = getLLM(0);

// Zod schema for structured output grading
const GraderSchema = z.object({
  isRelevant: z.boolean().describe("Whether the retrieved images contain the answer to the user's query."),
  reason: z.string().describe("A brief explanation for the decision.")
});

export const graderNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log("--- [NODE: GRADER] Evaluating visual relevance ---");

  if (state.retrievedPages.length === 0) {
    return { isRelevant: false, steps: ["Grader: No pages to grade."] };
  }

  // Bind the tool for structured output
  const llmWithTool = graderLLM.withStructuredOutput(GraderSchema, {
    name: "visual_relevance_grader",
  });

  // Construct multimodal content
  const content: any[] = [
    { type: "text", text: `Does the following set of images contain the necessary information to answer this query: "${state.query}"?` }
  ];

  for (const page of state.retrievedPages) {
    // Format the base64 string properly
    const base64Data = page.base64.split(",")[1] || page.base64;
    
    content.push({
      type: "image_url",
      image_url: {
        url: `data:image/jpeg;base64,${base64Data}`
      }
    });
  }

  try {
    // Wrap in a HumanMessage for compatibility across LLM providers
    const message = new HumanMessage({ content });
    const result = await llmWithTool.invoke([message]);
    
    return {
      isRelevant: result.isRelevant,
      steps: [`Grader evaluation: ${result.isRelevant} - ${result.reason}`]
    };
  } catch (error) {
    console.error("Grader failed:", error);
    // Default to true to allow synthesis to attempt an answer if grader errors out
    return {
      isRelevant: true,
      steps: ["Grader failed due to error, proceeding to synthesis."]
    };
  }
};
