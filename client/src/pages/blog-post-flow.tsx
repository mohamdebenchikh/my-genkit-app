import  { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { streamFlow } from 'genkit/beta/client';
import { toast } from 'sonner';
import { Loader2, Copy, Check } from "lucide-react";

interface BlogPostResult {
  title: string;
  content: string;
  tags: string[];
}

export default function BlogPostFlow() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [result, setResult] = useState<BlogPostResult | null>(null);
  const [streamedContent, setStreamedContent] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [copied, setCopied] = useState(false);

  const toneOptions = [
    { value: "professional", label: "Professional" },
    { value: "casual", label: "Casual" },
    { value: "informative", label: "Informative" },
    { value: "conversational", label: "Conversational" },
    { value: "authoritative", label: "Authoritative" },
    { value: "friendly", label: "Friendly" }
  ];

  const audienceOptions = [
    { value: "general audience", label: "General Audience" },
    { value: "developers", label: "Developers" },
    { value: "business professionals", label: "Business Professionals" },
    { value: "students", label: "Students" },
    { value: "beginners", label: "Beginners" },
    { value: "experts", label: "Experts" }
  ];

  const handleGenerateBlogPost = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic for your blog post.");
      return;
    }

    setProcessing(true);
    setError(null);
    setStreamedContent("");
    setResult(null);

    try {
      const streamResult = streamFlow({
        url: `http://localhost:8080/blogPostFlow`,
        input: { 
          topic: topic.trim(),
          tone: tone || "informative",
          targetAudience: targetAudience || "general audience"
        },
      });

      let fullContent = "";
      for await (const chunk of streamResult.stream) {
        fullContent += chunk;
        setStreamedContent(fullContent);
      }

      // Parse the final result with robust JSON handling
      try {
        // Clean the content by removing markdown code blocks and extra whitespace
        let cleanContent = fullContent.trim();
        
        // Remove various markdown code block formats
        cleanContent = cleanContent
          .replace(/^```json\s*/i, '')  // Remove opening ```json
          .replace(/^```\s*/, '')       // Remove opening ```
          .replace(/\s*```$/, '')       // Remove closing ```
          .trim();
        
        // Try to find JSON content if it's mixed with other text
        const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          cleanContent = jsonMatch[0];
        }
        
        // Fix common JSON issues in AI responses
        cleanContent = cleanContent
          .replace(/\\n/g, '\\n')       // Ensure proper newline escaping
          .replace(/\\"/g, '\\"')       // Ensure proper quote escaping
          .replace(/\n/g, '\\n')        // Escape actual newlines
          .replace(/\r/g, '\\r')        // Escape carriage returns
          .replace(/\t/g, '\\t')        // Escape tabs
            .replace(/\\{2,}/g, '\\');    // Replace multiple backslashes with a single one

        let parsedResult;
        try {
          parsedResult = JSON.parse(cleanContent);
        } catch (jsonError) {
            console.error("JSON Parsing error:", jsonError);
          // If direct parsing fails, try fixing quoted content
          const fixedContent = cleanContent.replace(/"content"\s*:\s*"([^"]*(?:\\.[^"]*)*)"/, (match, content) => {
            // Properly escape the content field
            console.log(match)
            const escapedContent = content
              .replace(/\\/g, '\\\\')
              .replace(/"/g, '\\"')
              .replace(/\n/g, '\\n')
              .replace(/\r/g, '\\r')
              .replace(/\t/g, '\\t');
            return `"content": "${escapedContent}"`;
          });
          
          parsedResult = JSON.parse(fixedContent);
        }
        
        // Validate the parsed result has required fields
        if (parsedResult && parsedResult.title && parsedResult.content && Array.isArray(parsedResult.tags)) {
          // Clean up the content for display
          parsedResult.content = parsedResult.content
            .replace(/\\n/g, '\n')
            .replace(/\\"/g, '"')
            .replace(/\\r/g, '\r')
            .replace(/\\t/g, '\t');
            
          setResult(parsedResult);
          setStreamedContent("");
        } else {
          throw new Error("Invalid blog post format - missing required fields");
        }
        
      } catch (parseError) {
        console.error("JSON Parsing error:", parseError);
        console.log("Raw content:", fullContent);
        
        // Advanced fallback: Extract content manually with better regex
        try {
          // Extract title with better handling
          const titleMatch = fullContent.match(/"title"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
          
          // Extract content with multiline support
          const contentMatch = fullContent.match(/"content"\s*:\s*"((?:[^"\\]|\\.)*)"/s);
          
          // Extract tags array
          const tagsMatch = fullContent.match(/"tags"\s*:\s*\[((?:[^\]\\]|\\.)*)\]/);
          
          if (titleMatch && contentMatch) {
            let extractedContent = contentMatch[1];
            
            // Properly unescape the content
            extractedContent = extractedContent
              .replace(/\\"/g, '"')
              .replace(/\\n/g, '\n')
              .replace(/\\r/g, '\r')
              .replace(/\\t/g, '\t')
              .replace(/\\\\/g, '\\');
            
            let extractedTags = ["blog", "ai-generated"];
            if (tagsMatch) {
              try {
                extractedTags = JSON.parse(`[${tagsMatch[1]}]`);
              } catch (tagError) {
                console.error("JSON Parsing error in tags:", tagError);
                console.warn("Could not parse tags, using defaults");
              }
            }
            
            const fallbackResult = {
              title: titleMatch[1].replace(/\\"/g, '"'),
              content: extractedContent,
              tags: extractedTags
            };
            
            setResult(fallbackResult);
            setStreamedContent("");
          } else {
            // Last resort: show raw content with basic formatting
            setError("Could not parse the generated content properly. Showing raw response.");
            setResult({
              title: "Generated Blog Post",
              content: `<pre>${fullContent}</pre>`,
              tags: ["unparsed", "raw-content"]
            });
          }
        } catch (fallbackError) {
          setError("Failed to parse AI response completely. Please try generating again with a different topic.");
          console.error("Fallback parsing also failed:", fallbackError);
        }
      }

      // Clear form after successful generation
      setTopic("");
      setTone("");
      setTargetAudience("");
      
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      console.error("Full error:", error);
      
      let errorMessage = "Error generating blog post. Please try again.";
      
      if (error.message?.includes('FAILED_PRECONDITION')) {
        errorMessage = "The AI model couldn't generate content for this topic. Try a different topic or make it more specific.";
      } else if (error.message?.includes('SAFETY')) {
        errorMessage = "Content was blocked by safety filters. Please try a different topic.";
      } else if (error.message?.includes('RATE_LIMIT')) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      } else if (error.message?.includes('404')) {
        errorMessage = "Blog post flow not found. Make sure your server is running with the correct flow.";
      }
      
      setError(errorMessage);
      toast.error(errorMessage);
      console.error("Error generating blog post:", error);
    } finally {
      setProcessing(false);
    }
  };

  const copyToClipboard = async () => {
    if (!result) return;
    
    const contentToCopy = `# ${result.title}\n\n${result.content}\n\nTags: ${result.tags.join(', ')}`;
    
    try {
      await navigator.clipboard.writeText(contentToCopy);
      setCopied(true);
      toast.success("Blog post copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
        console.error("Failed to copy to clipboard:", error);
      toast.error("Failed to copy to clipboard");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Blog Post Generator</CardTitle>
          <p className="text-muted-foreground">Create engaging blog posts with AI assistance</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="topic">Blog Post Topic *</Label>
            <Input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter your blog post topic..."
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tone">Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select tone" />
                </SelectTrigger>
                <SelectContent>
                  {toneOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="audience">Target Audience</Label>
              <Select value={targetAudience} onValueChange={setTargetAudience}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select target audience" />
                </SelectTrigger>
                <SelectContent>
                  {audienceOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="flex justify-end">
          <Button 
            onClick={handleGenerateBlogPost} 
            disabled={processing || !topic.trim()}
            className="min-w-[140px]"
          >
            {processing ? (
              <>
                <Loader2 className="animate-spin mr-2 h-4 w-4" />
                Generating...
              </>
            ) : (
              "Generate Blog Post"
            )}
          </Button>
        </CardFooter>
      </Card>

      {/* Streaming Content Display */}
      {streamedContent && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Loader2 className="animate-spin mr-2 h-4 w-4" />
              Generating Content...
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none bg-muted p-4 rounded-lg">
              <pre className="whitespace-pre-wrap text-sm">{streamedContent}</pre>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Final Result Display */}
      {result && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Generated Blog Post</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyToClipboard}
                  className="flex items-center gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setResult(null)}
                >
                  Clear
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Title */}
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{result.title}</h1>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {result.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>

              {/* Content with Typography */}
             <div 
  className="prose prose-neutral dark:prose-invert max-w-none 
             prose-headings:font-semibold prose-headings:tracking-tight
             prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg
             prose-p:text-sm prose-p:leading-7
             prose-a:text-primary prose-a:underline-offset-4 hover:prose-a:underline
             prose-strong:font-semibold 
             prose-code:relative prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:text-sm prose-code:font-mono
             prose-pre:overflow-x-auto prose-pre:rounded-lg prose-pre:bg-muted prose-pre:p-4
             prose-blockquote:border-l-2 prose-blockquote:border-border prose-blockquote:pl-6 prose-blockquote:italic
             prose-ul:list-disc prose-ol:list-decimal prose-li:marker:text-muted-foreground
             text-foreground"
  dangerouslySetInnerHTML={{ __html: result.content }}
/>
</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}