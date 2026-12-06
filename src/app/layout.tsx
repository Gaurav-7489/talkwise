import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "TalkWise — A little conversation. A lot of clarity.",
    template: "%s · TalkWise",
  },
  description:
    "Find someone who can help a topic click. Peer learning through text, voice, and video.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
