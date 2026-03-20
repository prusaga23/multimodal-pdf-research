import { Base64Image, VisionSearchRequest, VisionSearchResponseSchema } from "@vision-scientist/types";
import { IDocumentRetriever } from "../interfaces/retriever";
import { env } from "../config/env";

export class VisionServiceRetriever implements IDocumentRetriever {
  private baseUrl: string;

  constructor() {
    this.baseUrl = env.VISION_SERVICE_URL;
  }

  async search(query: string, topK: number = 5): Promise<Base64Image[]> {
    try {
      const requestPayload: VisionSearchRequest = {
        query,
        top_k: topK,
      };

      const response = await fetch(`${this.baseUrl}/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        throw new Error(`Vision service responded with status: ${response.status}`);
      }

      const rawData = await response.json();
      
      // Validate the response using Zod
      const parsedData = VisionSearchResponseSchema.parse(rawData);
      
      return parsedData.results;
    } catch (error) {
      console.error("Error calling Vision Service:", error);
      throw new Error("Failed to retrieve documents from Vision Service.");
    }
  }
}
