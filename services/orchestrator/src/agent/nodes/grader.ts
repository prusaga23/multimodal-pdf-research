import { AgentState } from "@vision-scientist/types";
import { ChatAnthropic } from "@langchain/anthropic";
import { z } from "zod";
import { env } from "../../config/env";

const graderLLM = new ChatAnthropic({
  modelName: "claude-3-5-sonnet-20240620",
  temperature: 0,
  anthropicApiKey: env.ANTHROPIC_API_KEY,
});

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

  // Construct message with images for Claude
  const content: any[] = [
    { type: "text", text: `Does the following set of images contain the necessary information to answer this query: "${state.query}"?` }
  ];

  for (const page of state.retrievedPages) {
    // Format the base64 string properly for LangChain Anthropic
    // Base64 from ColPali is usually "data:image/jpeg;base64,..."
    const base64Data = page.base64.split(",")[1] || page.base64;
    
    content.push({
      type: "image_url",
      image_url: {
        url: `data:image/jpeg;base64,${base64Data}`
      }
    });
  }

  try {
    const result = await llmWithTool.invoke(content);
    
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
