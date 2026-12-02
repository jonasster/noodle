import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";

// Noodle is a single screen: the builder. Older links such as /builder land on it too.
if (window.location.pathname !== "/") {
  window.history.replaceState(null, "", "/" + window.location.search + window.location.hash);
}

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Index />
    </TooltipProvider>
  </ThemeProvider>
);

export default App;
