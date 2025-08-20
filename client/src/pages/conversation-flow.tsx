/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { streamFlow } from "genkit/beta/client";
import { toast } from "sonner";
import { Loader2, Send, Bot, User } from "lucide-react";

type ChatMessage = {
  id: number;
  content: string;
  sender: "user" | "ai";
};

// Full, self-contained ConversationFlow component with robust streaming support
export default function ConversationFlow(){
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!processing) handleSendMessage();
    }
  };

  const clearChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setError(null);
  };

  // Helper: maps local messages to the server flow schema
  const buildFlowHistory = (localMsgs: ChatMessage[]) =>
    localMsgs.map(m => ({ role: m.sender === "user" ? "user" : "model", content: m.content }));

  // Helper to parse a single chunk into text (robust to common shapes)
  const parseChunkToText = (chunk: any): string => {
    try {
      if (chunk == null) return "";
      if (typeof chunk === "string") {
        const trimmed = chunk.trim();
        // try parse JSON-bodied chunks
        if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
          try {
            const parsed = JSON.parse(trimmed);
            return (
              parsed.text ?? parsed.delta ?? parsed.content ?? parsed.data ?? parsed.chunk ?? (Array.isArray(parsed.choices) && parsed.choices[0]?.text) ?? ""
            ) as string;
          } catch {
            return chunk;
          }
        }
        return chunk;
      } else if (typeof chunk === "object") {
        return (
          (chunk as any).text ?? (chunk as any).delta ?? (chunk as any).content ?? (chunk as any).data ?? (chunk as any).chunk ??
          ((Array.isArray((chunk as any).choices) && (chunk as any).choices[0]?.text) as any) ??
          ""
        ) as string;
      } else {
        return String(chunk);
      }
    } catch (e) {
      console.warn("Failed to parse chunk:", e);
      return String(chunk);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const userMessage = message.trim();
    const userId = Date.now();

    // Quick UX updates: add the user message immediately
    setMessages(prev => [...prev, { id: userId, content: userMessage, sender: "user" }]);
    setMessage("");
    setProcessing(true);
    setIsTyping(true);
    setError(null);

    // Build history for server and include the new user message (local snapshot)
    const localHistorySnapshot: ChatMessage[] = [
      ...messages,
      { id: userId, content: userMessage, sender: "user" },
    ];
    const flowHistory = buildFlowHistory(localHistorySnapshot);

    // Create a placeholder AI message we will update while streaming
    const aiId = userId + 1;
    setMessages(prev => [...prev, { id: aiId, content: "", sender: "ai" }]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulated = "";

    // Helper: try to extract a final textual response from a non-streaming result object
    const tryExtractFinalText = (obj: any): string | null => {
      if (!obj) return null;
      const candidates: any[] = [
        obj,
        obj.result,
        obj.output,
        obj.output?.modelResponse,
        obj.response,
        obj.modelResponse,
        obj.text,
        obj.outputText,
        obj.data,
      ];

      for (const c of candidates) {
        if (!c) continue;
        if (typeof c === "string" && c.trim()) return c.trim();
        if (typeof c === "object") {
          // Common nested shapes
          if (typeof c.modelResponse === "string" && c.modelResponse.trim()) return c.modelResponse.trim();
          if (typeof c.text === "string" && c.text.trim()) return c.text.trim();
          if (typeof c.outputText === "string" && c.outputText.trim()) return c.outputText.trim();
          if (Array.isArray(c.choices) && typeof c.choices[0]?.text === "string" && c.choices[0].text.trim()) return c.choices[0].text.trim();
          if (typeof c.content === "string" && c.content.trim()) return c.content.trim();
        }
      }
      return null;
    };

    try {
      const streamResult = await streamFlow({
        url: `http://localhost:8080/conversationFlow`,
        // IMPORTANT: match the server flow schema. Your flow required { userMessage, history }
        input: { userMessage, history: flowHistory },
      });

      console.debug("streamResult:", streamResult);

      // 1) If streamResult.stream is async-iterable (common)
      if (streamResult?.stream && typeof streamResult.stream[Symbol.asyncIterator] === "function") {
        for await (const chunk of streamResult.stream) {
          if (controller.signal.aborted) break;
          const chunkText = parseChunkToText(chunk);
          if (!chunkText) continue;
          accumulated += chunkText;
          // update placeholder
          setMessages(prev => prev.map(m => (m.id === aiId ? { ...m, content: accumulated } : m)));
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
          console.debug("chunk (async-iterable):", chunk, "=>", chunkText);
        }
      }
      // 2) If streamResult.stream is a Web ReadableStream (getReader)
      else if (streamResult?.stream && typeof streamResult.stream.getReader === "function") {
        const reader = streamResult.stream.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done || controller.signal.aborted) break;
          let raw: any = value;
          if (value instanceof Uint8Array || ArrayBuffer.isView(value) || value instanceof ArrayBuffer) {
            raw = decoder.decode(value as any);
          }
          const chunkText = parseChunkToText(raw);
          if (!chunkText) continue;
          accumulated += chunkText;
          setMessages(prev => prev.map(m => (m.id === aiId ? { ...m, content: accumulated } : m)));
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
          console.debug("chunk (ReadableStream):", raw, "=>", chunkText);
        }
      }
      // 3) array or other iterable
      else if (Array.isArray(streamResult?.stream)) {
        for (const chunk of streamResult.stream) {
          const chunkText = parseChunkToText(chunk);
          if (!chunkText) continue;
          accumulated += chunkText;
          setMessages(prev => prev.map(m => (m.id === aiId ? { ...m, content: accumulated } : m)));
        }
      }
      // 4) No stream — maybe server returned a final response object
      else {
        // Try to extract text from the returned object
        const final = tryExtractFinalText(streamResult) ?? tryExtractFinalText(streamResult?.stream) ?? tryExtractFinalText(streamResult?.result) ?? tryExtractFinalText(streamResult?.output);
        if (final) {
          accumulated += final;
          setMessages(prev => prev.map(m => (m.id === aiId ? { ...m, content: accumulated } : m)));
          console.debug("final (no stream):", final);
        } else {
          console.warn("Unknown stream shape and no final text found. Inspect streamResult in console.");
        }
      }

      // After handling all cases, if still no accumulated text, try one last extraction
      if (!accumulated.trim()) {
        const fallback = tryExtractFinalText(streamResult) ?? tryExtractFinalText(streamResult?.result) ?? tryExtractFinalText(streamResult?.output) ?? tryExtractFinalText(streamResult?.response);
        if (fallback) {
          accumulated = fallback;
          setMessages(prev => prev.map(m => (m.id === aiId ? { ...m, content: accumulated } : m)));
        }
      }

      // Finalize
      if (accumulated.trim()) {
        setMessages(prev => prev.map(m => (m.id === aiId ? { ...m, content: accumulated.trim() } : m)));
      } else {
        // remove placeholder if nothing returned
        setMessages(prev => prev.filter(m => m.id !== aiId));
        setError("No response from the model.");
        toast.error("No response from the model.");
      }
    } catch (err: any) {
      if (err?.name === "AbortError") {
        console.log("Stream aborted");
      } else {
        console.error("Error generating content:", err);
        setError("Error generating content. Please try again.");
        toast.error("Error generating content. Please try again.");
      }
      // cleanup placeholder
      setMessages(prev => prev.filter(m => m.id !== aiId));
    } finally {
      setProcessing(false);
      setIsTyping(false);
      if (abortControllerRef.current === controller) abortControllerRef.current = null;
    }
  };


  return (
    <div className="h-screen flex flex-col relative">
      {/* Header */}
      <div className="bg-background border-b p-4 z-10">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-semibold text-foreground">AI Assistant</h1>
          </div>
          {messages.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearChat}>
              Clear Chat
            </Button>
          )}
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 pb-32 bg-muted/30">
        <div className="max-w-4xl mx-auto space-y-4">
          {error && (
            <Alert variant={"destructive"} className="mx-auto max-w-2xl">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {messages.length === 0 && !error && (
            <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">
              <div className="text-center space-y-2">
                <Bot className="w-12 h-12 mx-auto text-muted-foreground/50" />
                <p>Start a conversation with your AI assistant</p>
              </div>
            </div>
          )}

          {/* Chat Messages */}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`flex space-x-2 max-w-xs sm:max-w-md lg:max-w-lg xl:max-w-xl ${msg.sender === "user" ? "flex-row-reverse space-x-reverse" : "flex-row"
                  }`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.sender === "user" ? "bg-primary" : "bg-secondary"
                    }`}
                >
                  {msg.sender === "user" ? (
                    <User className="w-4 h-4 text-primary-foreground" />
                  ) : (
                    <Bot className="w-4 h-4 text-secondary-foreground" />
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`px-3 py-2 rounded-2xl border shadow-sm ${msg.sender === "user" ? "bg-primary text-primary-foreground border-primary/20" : "bg-background border-border"
                    }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex space-x-2 max-w-xs">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-secondary-foreground" />
                </div>
                <div className="px-3 py-2 rounded-2xl border shadow-sm bg-background border-border">
                  <div className="flex items-center space-x-1">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    </div>
                    <span className="text-xs text-muted-foreground ml-2">AI is typing...</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Floating Input Area */}
      <div className="fixed bottom-10 left-0 right-0 p-4 z-20">
        <div className="max-w-3xl mx-auto">
          <div className="bg-background/95 backdrop-blur-sm border rounded-full shadow-lg px-4 py-2">
            <div className="flex space-x-3 items-center">
              <input
                value={message}
                onChange={handleMessageChange}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                disabled={processing}
                className="flex-1 bg-transparent border-0 outline-none text-foreground placeholder:text-muted-foreground text-sm"
                aria-label="Type your message"
              />
              <Button onClick={handleSendMessage} disabled={processing || !message.trim()} size="sm" className="rounded-full w-8 h-8 p-0 flex-shrink-0">
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
