import { Base64Image } from "@multimodal-pdf/types";
import { IDocumentRetriever } from "../interfaces/retriever";

/**
 * A mock retriever that returns a static "page" for testing multimodal flows
 * without requiring the Python Vision Inference service to be running.
 */
export class MockDocumentRetriever implements IDocumentRetriever {
  async search(query: string, topK: number = 1): Promise<Base64Image[]> {
    console.log(`[MOCK RETRIEVER] Simulating vision search for: "${query}"`);
    
    // A small 1x1 pixel transparent PNG in base64 as a placeholder
    const placeholderBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

    return [
      {
        base64: placeholderBase64,
        pageNumber: 3,
        score: 0.95,
        metadata: {
          filename: "sample-research.pdf",
          description: "This is a simulated page showing a chart of AI performance."
        }
      }
    ];
  }
}
