import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { streamFlow } from 'genkit/beta/client';
import { toast } from 'sonner';
import { Loader2 } from "lucide-react";

export default function SampleFlow() {

    
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<Array<string>>([]);
  const [error, setError] = useState<string | null>(null);
  const [proccessing, setProcessing] = useState(false);

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  }

  const handleGenerateContent = async () => {
    setProcessing(true);
    try {

      // Example: Streaming a flow
      const streamResult = streamFlow({
        url: `http://localhost:8080/simpleFlow`,
        input: { input: prompt },
      });

      for await (const chunk of streamResult.stream) {
        setResult(prev => [...prev, chunk]);
      }
      
      setPrompt(""); // Clear the prompt after generation

    } catch (error) {

      setError("Error generating content. Please try again.");
      toast.error("Error generating content. Please try again.");
      setResult([]); // Clear previous results on error
      console.error("Error generating Content:", error);
      // Handle error appropriately, e.g., show a notification or alert
    } finally {
      setProcessing(false);
    }
  }
  return (
    <div className="space-y-4">
        <Card>
            <CardHeader>
              <CardTitle>Content Generator</CardTitle>
            </CardHeader>
            <CardContent>
              {error && <Alert variant={'destructive'} className="mb-4 w-full">
                <AlertDescription>
                  {error}
                </AlertDescription>
              </Alert>}
              <Textarea value={prompt} onChange={handlePromptChange} placeholder="Enter your prompt here" className="mb-4" />

            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={handleGenerateContent} disabled={proccessing}>
                {proccessing ? <Loader2 className="animate-spin mr-2" /> : null}
                {proccessing ? "Generating..." : "Generate Content"}
              </Button>
            </CardFooter>
          </Card>
          {result.length > 0 && <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Generated Content</CardTitle>
                <Button variant="outline" onClick={() => setResult([])}>
                  Clear
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {result.map((chunk, index) => (
                  <div key={index}>
                    {chunk}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>}
    </div>
  );
}