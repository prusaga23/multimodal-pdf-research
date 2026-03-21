import { ChatOpenAI } from "@langchain/openai";
import { ChatAnthropic } from "@langchain/anthropic";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { env } from "../config/env";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";

export function getLLM(temperature: number = 0): BaseChatModel {
  switch (env.DEFAULT_MODEL) {
    case "openai":
      return new ChatOpenAI({
        modelName: env.OPENAI_MODEL,
        temperature,
        openAIApiKey: env.OPENAI_API_KEY,
      });
    case "anthropic":
      return new ChatAnthropic({
        modelName: env.ANTHROPIC_MODEL,
        temperature,
        anthropicApiKey: env.ANTHROPIC_API_KEY,
      });
    case "gemini":
    default:
      return new ChatGoogleGenerativeAI({
        modelName: env.GEMINI_MODEL,
        temperature,
        apiKey: env.GOOGLE_API_KEY,
      });
  }
}
