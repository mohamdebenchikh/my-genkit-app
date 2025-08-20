import { z } from 'genkit';
import { ai } from '../genkit.js'; // Import your Genkit instance

const simpleFlow = ai.defineFlow(
  {
    name: 'simpleFlow',
    inputSchema: z.object({ input: z.string() }),
    outputSchema: z.object({ output: z.string() }),
  },
  async ({ input }, { sendChunk }) => {
    const { text } = await ai.generate({
      prompt: input,
      onChunk: (c) => sendChunk(c.text),
    });
    return { output: text };
  },
);


export { simpleFlow };
