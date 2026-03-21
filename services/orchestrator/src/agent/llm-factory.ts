import { ChatOpenAI } from "@langchain/openai";
import { ChatAnthropic } from "@langchain/anthropic";
import { ChatGoogleGenAI } from "@langchain/google-genai";
import { env } from "../config/env";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";

export function getLLM(temperature: number = 0): BaseChatModel {
  switch (env.DEFAULT_MODEL) {
    case "openai":
      return new ChatOpenAI({
        modelName: "gpt-4o",
        temperature,
        openAIApiKey: env.OPENAI_API_KEY,
      });
    case "anthropic":
      return new ChatAnthropic({
        modelName: "claude-3-5-sonnet-20240620",
        temperature,
        anthropicApiKey: env.ANTHROPIC_API_KEY,
      });
    case "gemini":
    default:
      return new ChatGoogleGenAI({
        modelName: "gemini-1.5-pro",
        temperature,
        apiKey: env.GOOGLE_API_KEY,
      });
  }
}
