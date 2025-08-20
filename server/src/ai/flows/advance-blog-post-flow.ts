import { ai } from '../genkit.js';
import { 
  type GenerateBlogPostInput, 
  type GenerateBlogPostOutput, 
  GenerateBlogPostInputSchema, 
  GenerateBlogPostOutputSchema 
} from '../schemes/blog-post.js';

const blogPrompt = ai.definePrompt({
  name: 'generateBlogPostPrompt',
  input: { schema: GenerateBlogPostInputSchema },
  output: { schema: GenerateBlogPostOutputSchema.omit({ imageUrl: true }) }, // Omit image from this part of the flow
  prompt: `You are an expert blog post writer with deep knowledge across various topics. Create a comprehensive, engaging blog post based on the following specifications:

**Topic:** {{{topic}}}
**Tone:** {{{tone}}}
**Target Audience:** {{{targetAudience}}}
**Language:** {{{language}}}

**Content Requirements:**
- Write an SEO-optimized, compelling title (max 60 characters)
- Structure content with proper HTML formatting using: h2, h3, p, ul, ol, li, strong, em, blockquote
- Include an engaging introduction that hooks the reader
- Organize main content with clear subheadings (h2, h3)
- Provide actionable insights and valuable information
- End with a strong conclusion that summarizes key points
- Target 500-800 words for comprehensive coverage
- Use the specified tone consistently throughout
- Write for the target audience's knowledge level and interests

**Tags Requirements:**
- Generate 4-7 specific, relevant tags
- Include both broad and niche keywords
- Consider SEO value and searchability
- Mix topic-specific and audience-specific tags

IMPORTANT: Return ONLY a valid JSON object with 'title', 'content', and 'tags' keys. Do not include any other text or markdown outside the JSON object. Example: {"title": "My Title", "content": "<h2>Intro</h2><p>...</p>", "tags": ["tag1", "tag2"]}`
});

const generateAdvanceBlogPostFlow = ai.defineFlow(
  {
    name: 'generateAdvanceBlogPostFlow',
    inputSchema: GenerateBlogPostInputSchema,
    outputSchema: GenerateBlogPostOutputSchema,
  },
  async (input: GenerateBlogPostInput): Promise<GenerateBlogPostOutput> => {
    try {
      if (!input.topic?.trim()) {
        throw new Error('Topic is required and cannot be empty.');
      }

      // Generate the blog post content, title, and tags
      const { output: blogOutput } = await blogPrompt(input);
      
      if (!blogOutput) {
        throw new Error('Failed to generate structured blog content.');
      }

      let imageUrl: string | undefined = undefined;

      // Generate image if requested
      if (input.image) {
        try {
          const { media } = await ai.generate({
            model: 'googleai/gemini-2.0-flash-preview-image-generation',
            prompt: `Professional blog header image for: "${blogOutput.title}". Topic: ${input.topic}. Style: modern, clean, professional, suitable for ${input.targetAudience || 'general audience'}`,
            config: {
              responseModalities: ['TEXT', 'IMAGE'],
            },
          });

          imageUrl = media?.url;
          
          if (!imageUrl) {
            console.warn('Image generation requested but no image URL was returned.');
          }
        } catch (imageError) {
          console.error('Image generation failed:', imageError);
          console.warn('Continuing blog post generation without image.');
        }
      }

      // Return the complete blog post
      const result: GenerateBlogPostOutput = {
        content: blogOutput.content,
        title: blogOutput.title,
        tags: blogOutput.tags,
        imageUrl: imageUrl,
      };

      return result;

    } catch (error) {
      console.error('Blog post generation failed:', error);
      throw new Error(`Blog post generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
);

export { generateAdvanceBlogPostFlow };