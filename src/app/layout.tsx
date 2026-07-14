import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Like / Retweet 画像ジェネレーター',
  description:
    '2枚の画像を選ぶだけで、Xでよく見る「リポスト vs いいね」の対比画像を生成できます。',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
