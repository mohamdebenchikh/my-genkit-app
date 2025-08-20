import { ai } from '../genkit.js'; // Import your Genkit instance
import { z } from 'genkit';

// Define the input schema for your image generation flow
const generateImageInputSchema = z.object({
    prompt: z.string().describe('A descriptive prompt for the image to be generated.'),
});

// Define the output schema. Images are often returned as data URLs (Base64 encoded)
// or sometimes as direct URLs if the model hosts them temporarily.
// Using a string for now, assuming it will be a data URL or a hosted URL.
const generateImageOutputSchema = z.string().describe('The generated image as a data URL (e.g., base64) or a direct URL.');

export const imageFlow = ai.defineFlow(
    {
        name: 'generate-image-flow', // Name your flow appropriately
        inputSchema: generateImageInputSchema,
        outputSchema: generateImageOutputSchema,
    },
    async ({ prompt }) => {

        const result = await ai.generate({
            model: 'googleai/gemini-2.0-flash-preview-image-generation', // Specify the model for image generation
            prompt: prompt,
            config: {
                responseModalities: ['TEXT', 'IMAGE'],
            },
        });

        if (result.media?.url) {
            return result.media.url;
        } else {
            // Handle cases where no image is generated or the format is unexpected.
            throw new Error('No image was generated or output format is not recognized.');
        }
    },
);

// Export the image generation flow
export const generateImageFlow = imageFlow;