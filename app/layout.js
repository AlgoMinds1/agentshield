import "./globals.css";
import { DemoProvider } from "@/components/demo/DemoProvider";
import { AppHeader } from "@/components/demo/AppHeader";
import { StepBar } from "@/components/demo/StepBar";

export const metadata = {
  title: "AgentShield",
  description:
    "Stop prompt injection from turning emails into data leaks.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#F7F5EF] text-[#252A26]">
        <DemoProvider>
          <AppHeader />
          <StepBar />
          <main className="flex-1">{children}</main>
        </DemoProvider>
      </body>
    </html>
  );
}
