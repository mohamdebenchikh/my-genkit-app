import { z } from 'genkit';
import { ai } from '../genkit.js'; // Import your Genkit instance
// Define TypeScript interfaces
interface BlogPostInput {
  topic: string;
  tone?: string | undefined;
  targetAudience?: string | undefined;
}

interface BlogPostOutput {
  title: string;
  content: string;
  tags: string[];
}

interface ParsedBlogPost {
  title: string;
  content: string;
  tags: string[];
}



const blogPostFlow = ai.defineFlow(
  {
    name: 'blogPostFlow',
    inputSchema: z.object({ 
      topic: z.string().describe('The topic or subject for the blog post'),
      tone: z.string().optional().describe('The tone of the blog post (e.g., professional, casual, informative)'),
      targetAudience: z.string().optional().describe('The target audience for the blog post')
    }),
    outputSchema: z.object({ 
      title: z.string().describe('The blog post title'),
      content: z.string().describe('The blog post content formatted in HTML'),
      tags: z.array(z.string()).describe('Relevant tags for the blog post')
    }),
  },
  async ({ topic, tone = 'informative', targetAudience = 'general audience' }: BlogPostInput, { sendChunk }): Promise<BlogPostOutput> => {
    // Validate input
    if (!topic || topic.trim().length < 3) {
      throw new Error('Topic must be at least 3 characters long');
    }

    const prompt = `Write a blog post about "${topic.trim()}".

Content Requirements:
- Engaging title (max 60 characters)
- Well-structured HTML content (400+ words)
- Use these HTML tags only: h2, h3, p, ul, ol, li, strong, em
- 5-7 relevant tags
- Tone: ${tone}
- Audience: ${targetAudience}

CRITICAL: Return ONLY valid JSON. No markdown, no code blocks, no extra text.

Format exactly like this:
{"title":"Your Title Here","content":"<h2>Section</h2><p>Content here</p>","tags":["tag1","tag2","tag3"]}

Important JSON rules:
- Use double quotes only
- Escape quotes in content as \\"
- Keep content on single line
- No line breaks in JSON structure`;

    const { text } = await ai.generate({
      prompt,
      onChunk: (c) => sendChunk(c.text),
      config: {
        temperature: 0.7,
        maxOutputTokens: 4000,
        topP: 0.8,
        topK: 40,
        stopSequences: [],
        safetySettings: [
          {
            category: 'HARM_CATEGORY_HATE_SPEECH',
            threshold: 'BLOCK_ONLY_HIGH'
          },
          {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT', 
            threshold: 'BLOCK_ONLY_HIGH'
          },
          {
            category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
            threshold: 'BLOCK_ONLY_HIGH'
          },
          {
            category: 'HARM_CATEGORY_HARASSMENT',
            threshold: 'BLOCK_ONLY_HIGH'
          }
        ]
      }
    });

    try {
      // Parse the JSON response
      const blogPost: ParsedBlogPost = JSON.parse(text);
      
      return {
        title: blogPost.title,
        content: blogPost.content,
        tags: blogPost.tags
      };
    } catch (error: unknown) {
      // Fallback parsing if JSON parsing fails
      console.warn('Failed to parse JSON response, attempting manual extraction');
      
      // Extract title (look for "title": pattern)
      const titleMatch: RegExpMatchArray | null = text.match(/"title"\s*:\s*"([^"]+)"/);
      const title: string = titleMatch?.[1] ?? 'Generated Blog Post';
      
      // Extract content (look for "content": pattern)
      const contentMatch: RegExpMatchArray | null = text.match(/"content"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      const content: string = contentMatch?.[1]?.replace(/\\"/g, '"').replace(/\\n/g, '\n') ?? text;
      
      // Extract tags (look for "tags": pattern)
      const tagsMatch: RegExpMatchArray | null = text.match(/"tags"\s*:\s*\[((?:[^\]\\]|\\.)*)\]/);
      let tags: string[] = [];
      if (tagsMatch) {
        try {
          tags = JSON.parse(`[${tagsMatch[1]}]`) as string[];
        } catch {
          // If tags parsing fails, create some default tags based on topic
          tags = [topic.toLowerCase().replace(/\s+/g, '-'), 'blog', 'article'];
        }
      }
      
      return {
        title,
        content,
        tags
      };
    }
  }
);

export { blogPostFlow, type BlogPostInput, type BlogPostOutput };