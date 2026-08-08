import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "설담의 노래책",
  description: "버튜버 노래책 — 앨범 표지와 함께하는 노래 모음",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard 폰트 (한국어 최적화, CDN) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
        />
      </head>
      <body>
        <div className="bg-dreamy">
          <Header />
          <main className="container-cute pb-20 pt-6">{children}</main>
            <footer className="container-cute py-8 text-center text-sm text-gray-400">
            <p>
              🎵 설담의 노래책 · 앨범 커버 제공:{" "}
              <a
                href="https://www.apple.com/itunes/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-dotted underline-offset-4 hover:text-peach-400"
              >
                iTunes
              </a>
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
