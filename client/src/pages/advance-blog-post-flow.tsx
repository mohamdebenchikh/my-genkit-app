import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { runFlow } from 'genkit/beta/client';
import { Loader2 } from "lucide-react";

// Shadcn UI Components
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface GenerateBlogPostOutput {
  content: string;
  title?: string;
  tags?: string[];
  imageUrl?: string;
}

const toneOptions = [
  { value: "professional", label: "Professional" },
  { value: "casual", label: "Casual" },
  { value: "informative", label: "Informative" },
  { value: "conversational", label: "Conversational" },
  { value: "authoritative", label: "Authoritative" },
  { value: "friendly", label: "Friendly" },
  { value: "humorous", label: "Humorous" },
  { value: "technical", label: "Technical" }
];

const audienceOptions = [
  { value: "general audience", label: "General Audience" },
  { value: "developers", label: "Developers" },
  { value: "business professionals", label: "Business Professionals" },
  { value: "students", label: "Students" },
  { value: "beginners", label: "Beginners" },
  { value: "experts", label: "Experts" },
  { value: "marketers", label: "Marketers" },
  { value: "entrepreneurs", label: "Entrepreneurs" }
];

const languageOptions = [
  { value: "English", label: "English" },
  { value: "Spanish", label: "Spanish" },
  { value: "French", label: "French" },
  { value: "German", label: "German" },
  { value: "Italian", label: "Italian" },
  { value: "Portuguese", label: "Portuguese" },
  { value: "Dutch", label: "Dutch" },
  { value: "Russian", label: "Russian" },
  { value: "Japanese", label: "Japanese" },
  { value: "Korean", label: "Korean" },
  { value: "Chinese", label: "Chinese" },
  { value: "Arabic", label: "Arabic" }
];

export default function AdvancedBlogGenerator() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState(toneOptions[0].value);
  const [targetAudience, setTargetAudience] = useState(audienceOptions[0].value);
  const [language, setLanguage] = useState(languageOptions[0].value);
  const [includeImage, setIncludeImage] = useState(false);
  const [result, setResult] = useState<GenerateBlogPostOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleGenerateBlogPost = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic for your blog post.");
      return;
    }

    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const response = await runFlow<GenerateBlogPostOutput>({
        url: `http://localhost:8080/generateAdvanceBlogPostFlow`,
        input: {
          topic: topic.trim(),
          tone,
          targetAudience,
          language,
          image: includeImage,
        },
      });

      setResult(response);
      setTopic("");
      setTone(toneOptions[0].value);
      setTargetAudience(audienceOptions[0].value);
      setLanguage(languageOptions[0].value);
      setIncludeImage(false);

    } catch (error) {
      console.error("Generation error:", error);
      setError("Error generating blog post. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">
            Advanced Blog Post Generator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter your blog post topic..."
              className="w-full"
            />
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Select onValueChange={setTone} defaultValue={tone}>
                <SelectTrigger className="w-full sm:w-1/3">
                  <SelectValue placeholder="Select Tone" />
                </SelectTrigger>
                <SelectContent>
                  {toneOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select onValueChange={setLanguage} defaultValue={language}>
                <SelectTrigger className="w-full sm:w-1/3">
                  <SelectValue placeholder="Select Language" />
                </SelectTrigger>
                <SelectContent>
                  {languageOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select onValueChange={setTargetAudience} defaultValue={targetAudience}>
                <SelectTrigger className="w-full sm:w-1/3">
                  <SelectValue placeholder="Select Audience" />
                </SelectTrigger>
                <SelectContent>
                  {audienceOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeImage"
                checked={includeImage}
                onCheckedChange={(checked: boolean) => setIncludeImage(checked)}
              />
              <Label htmlFor="includeImage">Generate Image</Label>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-end">
          <Button
            onClick={handleGenerateBlogPost}
            disabled={processing || !topic.trim()}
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

      {/* Content Display */}
      {result && (
        <Card>
          <CardHeader>
            {result.title && <CardTitle>{result.title}</CardTitle>}
          </CardHeader>
          <CardContent className="space-y-4">
            {result.imageUrl && (
              <img
                src={result.imageUrl}
                alt={result.title || "Generated Blog Image"}
                className="w-full object-cover rounded-lg"
              />
            )}
            {result.content && (
              <div
                className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-p:text-sm prose-p:leading-7 prose-a:text-primary prose-a:underline-offset-4 hover:prose-a:underline prose-strong:font-semibold prose-code:relative prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:text-sm prose-code:font-mono prose-pre:overflow-x-auto prose-pre:rounded-lg prose-pre:bg-muted prose-pre:p-4 prose-blockquote:border-l-2 prose-blockquote:border-border prose-blockquote:pl-6 prose-blockquote:italic prose-ul:list-disc prose-ol:list-decimal prose-li:marker:text-muted-foreground text-foreground"
                dangerouslySetInnerHTML={{ __html: result.content }}
              />
            )}
            {result.tags && result.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-4">
                {result.tags.map((tag: string, index: number) => (
                  <Badge key={index} variant="secondary">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}