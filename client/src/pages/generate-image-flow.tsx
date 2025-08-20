import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { runFlow } from 'genkit/beta/client';
import { toast } from 'sonner';
import { Loader2 } from "lucide-react";

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<string | null>(null); // Use a single string for the image data
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  }

  const handleGenerateImage = async () => {
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      // Use runFlow for a single, non-streaming response
      const imageResult = await runFlow({
        url: `http://localhost:8080/generateImageFlow`, // Ensure this matches your flow name
        input: { prompt: prompt },
      });

      // Assuming the flow returns a Base64-encoded string
      // The imageResult will be the string "data:image/jpeg;base64,...".
      if (imageResult) {
        setResult(imageResult);
        toast.success("Image generated successfully!");
      } else {
        setError("The model did not return any image data.");
        toast.error("The model did not return any image data.");
      }
      setPrompt("");
      
    } catch (error) {
      setError("Error generating image. Please try again.");
      toast.error("Error generating image. Please try again.");
      console.error("Error generating image:", error);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Genkit Image Generator 🎨</CardTitle>
        </CardHeader>
        <CardContent>
          {error && <Alert variant={'destructive'} className="mb-4 w-full">
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>}
          <Textarea 
            value={prompt} 
            onChange={handlePromptChange} 
            placeholder="Enter a prompt for your image, e.g., 'A futuristic city at sunset, digital art'." 
            className="mb-4" 
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button 
            onClick={handleGenerateImage} 
            disabled={processing || !prompt.trim()}
          >
            {processing ? <Loader2 className="animate-spin mr-2" /> : null}
            {processing ? "Generating..." : "Generate Image"}
          </Button>
        </CardFooter>
      </Card>
      {result && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Generated Image</CardTitle>
              <Button variant="outline" onClick={() => setResult(null)}>
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* The `src` attribute of the `img` tag directly accepts a Base64 string (data URL). */}
            <img src={result} alt="Generated from prompt" className="w-full h-auto rounded-md" />
            
          </CardContent>
        </Card>
      )}
    </div>
  );
}