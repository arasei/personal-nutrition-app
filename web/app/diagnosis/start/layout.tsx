// web/app/diagnosis/start/layout.tsx



// 【全体の概要】
// # 診断開始ページの共通の外枠コンポーネント
// # 診断開始ページに配置するコンポーネントについて


// 【役割】
// # 入口・入力
// - `diagnosis/start` を包む ServerComponent。

// # 描画
// - 画面高以上の縦並びコンテナに`SiteFooter` を配置する。
// - 子ページが本文の幅や内容を決める。

// # 関連・変更の影響
// - ヘッダーvariantは共通部品への表示指定。
// - 認証 と データアクセスの判定はページ・API側にある。
// - 外枠やヘッダーの変更はこのルート配下の画面に適用される。


// 【ポイント】
// # 現在は、診断開始用ヘッダー と 診断開始用ページ内容 の配置のみを担当。
// # 認証機能は持たない。
// - ログイン状態の確認 と 診断開始処理 は既存ページ側(StartButton)で行う
// - データへのアクセス権限の確認は既存API側で行う




// # children に渡される、React で表示できる内容の型を読み込む
import type { ReactNode } from "react";
// # 共通ヘッダーを読み込む
import SiteHeader from "@/components/ui/layout/SiteHeader";
import SiteFooter from "@/components/ui/layout/SiteFooter";



// # 受け取る children(既存ページ内容) の型を定義
type DiagnosisStartLayoutProps = {
  children: ReactNode;
};



// # ヘッダーの下の領域に Children(既存ページ内容) として配置し、表示
export default function DiagnosisStartLayout({
  children,
}: DiagnosisStartLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="diagnosis" />

      <div className="flex-1">
        {children}
      </div>

      <SiteFooter />
    </div>
  );
}
