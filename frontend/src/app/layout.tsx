import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nova AI — Real-Time Spring Boot Chatbot",
  description: "AI-powered real-time chatbot built with Next.js, Tailwind CSS, Spring Boot, and MongoDB",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("color-scheme");if(m==="light"||m==="dark"){document.querySelector('meta[name="color-scheme"]').content=m;}}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
