import express, { Request, Response } from "express";
import cors from "cors";
import { env } from "./config/env";
import { visionAgent } from "./agent/graph";
import { AgentState } from "@multimodal-pdf/types";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", service: "Multimodal PDF Research Orchestrator" });
});

/**
 * Endpoint to stream the agent's progress to the frontend.
 * We use Server-Sent Events (SSE) so the UI can update the "Thinking" state.
 */
app.post("/chat", async (req: Request, res: Response) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: "Query is required" });
  }

  // Set up SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const sendEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const initialState: Partial<AgentState> = {
      query,
      steps: [],
      retrievedPages: [],
      isRelevant: false,
      finalAnswer: null,
    };

    // Stream the steps of the LangGraph
    const stream = await visionAgent.stream(initialState, {
      streamMode: "values"
    });

    for await (const state of stream) {
      // Omit base64 images from the stream payload to save bandwidth, 
      // but send the metadata/page numbers if needed.
      const safeState = {
        ...state,
        retrievedPages: state.retrievedPages.map((p: any) => ({
          pageNumber: p.pageNumber,
          score: p.score
        }))
      };
      
      sendEvent("state", safeState);
    }

    sendEvent("end", { message: "Stream complete" });
  } catch (error) {
    console.error("Error in agent execution:", error);
    sendEvent("error", { message: "Internal Server Error" });
  } finally {
    res.end();
  }
});

app.listen(env.PORT, () => {
  console.log(`🚀 Orchestrator Service running on port ${env.PORT}`);
});
