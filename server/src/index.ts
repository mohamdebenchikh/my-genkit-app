import { expressHandler } from '@genkit-ai/express';
import express from 'express';
import cors from 'cors';
import { simpleFlow } from './ai/flows/sample-flow.js';
import { blogPostFlow } from './ai/flows/blog-post-flow.js';
import { generateImageFlow } from './ai/flows/generate-image-flow.js';
import { generateAdvanceBlogPostFlow } from './ai/flows/advance-blog-post-flow.js';
import { conversationFlow } from './ai/flows/conversationFlow.js';


const app = express();
app.use(cors())
app.use(express.json());

app.post('/simpleFlow', expressHandler(simpleFlow));
app.post('/blogPostFlow', expressHandler(blogPostFlow));
app.post('/generateImageFlow', expressHandler(generateImageFlow));
app.post('/generateAdvanceBlogPostFlow', expressHandler(generateAdvanceBlogPostFlow));
app.post('/conversationFlow', expressHandler(conversationFlow));

app.listen(8080, () => {
  console.log('Express server listening on port 8080');
});