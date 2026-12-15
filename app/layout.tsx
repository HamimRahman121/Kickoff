import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import "./globals.css";
import { QueryProvider } from "@/providers/query-provider";
export const metadata = {
  title: "Kickoff — Football gear",
  description:
    "Shop jerseys, turf boots, match footballs and training essentials.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
