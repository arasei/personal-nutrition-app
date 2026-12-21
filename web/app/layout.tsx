// web/app/layout.tsx

// 【全体の概要】
// #  アプリ全体に共通するHTML構造・フォント・metadata・CSS・キャッシュ監視 最上位レイアウト
// - 各フロントページを包む大きな箱のイメージ
// - ほぼ全てのフロントページの土台


// 【役割】
// # 入口・入力
// - 全画面を包む`RootLayout`。
// - `children` を受け取る`Server Component`。

// # 処理
// - `globals.css` を読み込み、`Geist` と `Geist Mono`のCSS変数 をbodyに設定する。
// - `html lang="ja"` と アプリ名・説明の`metadata` を定義する。

// # 共通処理
// - body内で `AuthCacheSync` を配置してから各ページ を描画する。
// - 認証変更時 の 診断キャッシュ整理 が 全画面で利用される。

// # 変更の影響
// - metadata・フォント・全体CSS・キャッシュ監視 の 配置はアプリ全体へ影響する。
// - 認証判定 や 各画面へのリダイレクト は対応するページ・部品に実装されている。



// # `Next.js` が用意している `Metadata` という型を読み込む
// - `Metadata` に 正しい形式の値かどうか を確認するため
import type { Metadata } from "next";
// # Next.js のフォント機能を読み込む
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AuthCacheSync from "@/components/auth/AuthCacheSync";

// # `Geist` というフォント
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// # `Geist_Mono`
// - プログラムコードを一定幅で表示するためのフォント
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// # `metadata`
// - このwebアプリは何なのかを設定
// `title`
// - ブラウザタブなどに表示するページのタイトル
// `applicationName`
// - HTMLのメタ情報としてアプリ名を伝える。画面のヘッダー文字を変更する設定ではない。
// `description`
// - ページの内容を説明するメタ情報です。現在は、現時点でできる内容を説明している。
export const metadata: Metadata = {
  title: "Nutriflecta",
  applicationName: "Nutriflecta",
  description: "Nutriflectaは、生活習慣や体調に関する質問から栄養素の不足傾向を確認し、食品や料理の提案を通して自分の食生活を振り返るWebアプリです。",
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // # `lang="ja"`
    // - webページ全体に「このページは日本語です」と名札をつける
    // # `geistSans.variable` / `geistMono.variable`
    // - webページ全体に適応するフォントを定義している
    // # `{children}`
    // - ログインページ・診断ページ・結果ページ・履歴ページ などが入る
    <html lang="ja">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* # 認証変更時のキャッシュ整理 */}
        <AuthCacheSync />
        {children}
      </body>
    </html>
  );
}
