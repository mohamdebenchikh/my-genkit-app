import { ai } from "../genkit.js";
import { z } from "genkit";

// Define the schema for a single message in the conversation.
// We can infer the TypeScript type directly from the schema.
const messageSchema = z.object({
  role: z.enum(['user', 'model']),
  content: z.string(),
});

// Infer the TypeScript type for a message array.
type Message = z.infer<typeof messageSchema>;

// Define the input schema for the flow, which includes the conversation history.
const chatInputSchema = z.object({
  userMessage: z.string(),
  history: z.array(messageSchema),
});

// Infer the TypeScript type for the flow's input.
type ChatInput = z.infer<typeof chatInputSchema>;

// Define the output schema
const chatOutputSchema = z.object({
  modelResponse: z.string(),
  updatedHistory: z.array(messageSchema),
});

// Infer the TypeScript type for the flow's output.
type ChatOutput = z.infer<typeof chatOutputSchema>;

// Explicitly type the flow using the defined input and output types.
const conversationFlow = ai.defineFlow(
  {
    name: 'conversationFlow',
    inputSchema: chatInputSchema,
    outputSchema: chatOutputSchema,
  },
  async ({ userMessage, history }: ChatInput) => {
    // Create the full prompt by combining history and the new message.
    // Ensure the history array is typed correctly.
    const fullPrompt: Message[] = history.concat({
      role: 'user',
      content: userMessage,
    });

    const { text } = await ai.generate({
      prompt: fullPrompt.map(m => ({ text: m.content, role: m.role })),
    });

    // Update the history with the new user and model messages.
    const updatedHistory: Message[] = fullPrompt.concat({
      role: 'model',
      content: text,
    });

    // Return the new response and the complete, updated history.
    return {
      modelResponse: text,
      updatedHistory: updatedHistory,
    };
  }
);

export { conversationFlow };
