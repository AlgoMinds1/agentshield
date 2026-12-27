import "./globals.css";

export const metadata = {
  title: "AgentShield | Agent Playground",
  description:
    "Secure AI Agent Execution Against Prompt Injection and Tool Misuse.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
