import { ThemeProvider } from "@/components/theme-provider"
import { ModeToggle } from "@/components/mode-toggle";
// import SampleFlow from "@/pages/sample-flow";
import { Toaster } from "./components/ui/sonner";
// import BlogPostFlow from "./pages/blog-post-flow";
// import ImageGenerator from "./pages/generate-image-flow";
// import AdvanceBlogPostFlow from "./pages/advance-blog-post-flow";
import ConversationFlow from "./pages/conversation-flow";


export default function App() {

  return (
    <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <div className="min-h-screen w-full">
        <div className="h-16 border-b  flex items-center justify-between px-4">
          <h1 className="text-xl font-bold">My App</h1>
          <ModeToggle />
        </div>
        <div className="max-w-6xl mx-auto p-4" >

          <ConversationFlow />

        </div>

      </div>
      <Toaster />
    </ThemeProvider>
  );
}