import { visionAgent } from "../src/agent/graph";
import { AgentState } from "../src/agent/state";
import dotenv from "dotenv";

dotenv.config();

// Enable MOCK_MODE for smoke testing the multimodal logic without Docker
process.env.MOCK_MODE = "false";

async function runSmokeTest() {
  console.log("🚀 Running smoke test for Multimodal PDF Research Agent...");
  console.log(`Model: ${process.env.DEFAULT_MODEL || 'gemini'} (${process.env.GEMINI_MODEL || 'gemini-1.5-pro'})`);

  const initialState: Partial<AgentState> = {
    query: "What are the key policy highlights mentioned in the AI Index 2025 document?",
    steps: [],
    retrievedPages: [],
    isRelevant: false,
    finalAnswer: null,
  };

  try {
    console.log("Streaming graph execution...");
    const stream = await visionAgent.stream(initialState, {
      streamMode: "values"
    });

    for await (const state of stream) {
      console.log(`[NODE]: ${state.steps?.[state.steps.length - 1] || 'Starting...'}`);
      
      // If we got a final answer, we're done
      if (state.finalAnswer) {
        console.log("\n--- FINAL ANSWER ---");
        console.log(state.finalAnswer);
        console.log("--------------------\n");
      }
    }
    
    console.log("✅ Smoke test complete!");
  } catch (error: any) {
    console.error("❌ Smoke test failed:");
    console.error(error.message);
    if (error.message.includes("failed to fetch")) {
      console.log("Note: This failure is expected if the Python Vision Service is not running.");
    }
  }
}

runSmokeTest();
