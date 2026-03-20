import { z } from "zod";

// --- API SCHEMAS --- //

export const Base64ImageSchema = z.object({
  base64: z.string().describe("Base64 encoded string of the image"),
  pageNumber: z.number().optional().describe("Page number from the original PDF"),
  score: z.number().optional().describe("Similarity score from ColPali"),
  metadata: z.record(z.any()).optional().describe("Additional metadata"),
});

export type Base64Image = z.infer<typeof Base64ImageSchema>;

export const VisionSearchRequestSchema = z.object({
  query: z.string().describe("The user's text query"),
  top_k: z.number().default(5).describe("Number of top pages to retrieve"),
});

export type VisionSearchRequest = z.infer<typeof VisionSearchRequestSchema>;

export const VisionSearchResponseSchema = z.object({
  results: z.array(Base64ImageSchema),
});

export type VisionSearchResponse = z.infer<typeof VisionSearchResponseSchema>;

// --- AGENT STATE INTERFACE --- //

/**
 * Extensible Agent State tracking for LangGraph.js orchestration.
 */
export interface AgentState {
  /** The original user intent */
  query: string;
  
  /** An array of research steps taken */
  steps: string[];
  
  /** An array of base64 images/metadata from ColPali */
  retrievedPages: Base64Image[];
  
  /** A boolean flag from the Grader node determining relevance */
  isRelevant: boolean;
  
  /** The synthesized final response */
  finalAnswer: string | null;
  
  /** Allow extensibility */
  [key: string]: any;
}
