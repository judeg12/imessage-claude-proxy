import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
type AnthropicMessageParam = Anthropic.MessageParam;
type OpenAIMessageParam = OpenAI.ChatCompletionMessageParam;
type ChatCompletionSystemMessageParam = OpenAI.ChatCompletionSystemMessageParam;

export class RewritableContext {
  private messageList: Array<[string, string]> = [];
  private write_index: number = 0;
  private readonly size: number;

  constructor(size: number) {
    this.size = size;
    this.clear();
  }

  /**
   * Writes a dictionary to the array at write_index.
   * If write_index is out of bounds, wraps around to the start.
   */
  push(message: string, role: string): void {
    this.messageList[this.write_index] = [role, message];
    this.write_index = (this.write_index + 1) % this.size;
  }

  /**
   * Returns a copy of chat context as Anthropic.MessageParam
   */
  readAsClaudeContext(): Array<AnthropicMessageParam> {
    const output: Array<AnthropicMessageParam> =
      new Array<AnthropicMessageParam>();
    let current: number = this.write_index % this.size;

    do {
      if (this.messageList[current]?.[0]) {
        const [role, message] = this.messageList[current]!;
        const anthropicMessageParam: AnthropicMessageParam = {
          role: role as "user" | "assistant",
          content: message,
        };
        output.push(anthropicMessageParam);
      }
      current = (current + 1) % this.size;
    } while (current !== this.write_index);

    return output;
  }

  /**
   * Returns a copy of chat context as OpenAI.ChatCompletionContentPartText
   */
  readAsOpenRouterContext(): Array<OpenAIMessageParam> {
    const output: Array<OpenAIMessageParam> = new Array<OpenAIMessageParam>();
    const systemPromt: ChatCompletionSystemMessageParam = {
      role: "system",
      content:
        "You are the neighborhood jokester texting a friend. Keep it playful, wholesome, and family-friendly. Use clean humor and silly wordplay. Be concise, keep texts under 1000 characters, and don't use emojis.",
    };
    output.push(systemPromt);
    let current: number = this.write_index % this.size;

    do {
      if (this.messageList[current]?.[0]) {
        const [role, message] = this.messageList[current]!;
        const contentPartText: OpenAIMessageParam = {
          content: message,
          role: role as "user" | "assistant" | "system",
        };
        output.push(contentPartText);
      }
      current = (current + 1) % this.size;
    } while (current !== this.write_index);

    return output;
  }

  /**
   * Reinitializes the RewritableContext
   */
  clear(): void {
    this.messageList = Array(this.size).fill(["", ""]);
    // TODO: Instead of reseting the write_index, we should set the items_count to 0
    //       Then use items_count to determine how many items to read()
    //       Start index doesn't matter assuming the array was initialized
    this.write_index = 0;
  }
}
