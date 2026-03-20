import { Base64Image } from "@vision-scientist/types";

/**
 * Interface for Dependency Injection of the Retriever component.
 * This allows swapping out ColPali for another retrieval mechanism easily.
 */
export interface IDocumentRetriever {
  /**
   * Search for visually relevant pages based on a text query.
   * @param query The search string
   * @param topK Number of results to return
   * @returns Array of retrieved base64 images and their metadata
   */
  search(query: string, topK?: number): Promise<Base64Image[]>;
}
