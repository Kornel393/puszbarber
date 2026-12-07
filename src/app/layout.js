import "./globals.css";
import { AuthProvider } from "@/lib/auth";

export const metadata = {
  title: "Szkolny Helpdesk",
  description: "System zgłaszania usterek w szkole",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl" className="dark">
      <body className="min-h-screen bg-black text-white antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}