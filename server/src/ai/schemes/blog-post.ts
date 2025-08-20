import {z} from 'zod';



export const GenerateBlogPostInputSchema = z.object({
    topic: z.string().describe('The topic or subject for the blog post'),
    tone: z.string().optional().describe('The tone of the blog post (e.g., professional, casual, informative)'),
    targetAudience: z.string().optional().describe('The target audience for the blog post'),
    language: z.string().optional().describe('The language of the blog post (e.g., English, French, Spanish)'),
    image: z.boolean().optional().describe('Whether to include an image in the blog post'),
});

export type GenerateBlogPostInput = z.infer<typeof GenerateBlogPostInputSchema>;


export const GenerateBlogPostOutputSchema = z.object({
    title: z.string().describe('The blog post title'),
    content: z.string().describe('The blog post content formatted in HTML'),
    tags: z.array(z.string()).describe('Relevant tags for the blog post'),
    imageUrl: z.string().optional().describe('URL of the image included in the blog post, if any'),
});

export type GenerateBlogPostOutput = z.infer<typeof GenerateBlogPostOutputSchema>;


