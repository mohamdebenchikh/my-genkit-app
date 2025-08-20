import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';
import dotenv from 'dotenv';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? "";

export const ai = genkit({
    plugins: [googleAI({ apiKey: GEMINI_API_KEY })],
    model: googleAI.model('gemini-2.5-flash'),
});
