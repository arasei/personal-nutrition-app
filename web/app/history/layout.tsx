// web/app/history/layout.tsx


// 【全体の概要】
// # 診断履歴一覧ページ・診断履歴詳細ページ の共通外枠(レイアウト・配置)コンポーネント。
// - 診断履歴一覧ページ・診断履歴詳細ページ に共通表示する `ログインユーザー専用共通ヘッダー` と. 表示内容のレイアウト・配置



// 【役割】
// # 入口・入力
// - `/history` と `/history/[diagnosisId]` を包む`Server Component`・`HistoryLayout` が `children: ReactNode` を受け取る。

// # 描画
// - 画面高以上の縦並びコンテナーに `SiteHeader variant="member"`・`flex-1` の本文領域・`SiteFooter` を配置する。
// - 子ページが本文の幅や内容を決める。

// # 関連・変更の影響
// - ヘッダーvariantは共通部品への表示指定。
// - 認証 と データアクセスの判定 は ページ・API側にある。
// - 外枠やヘッダーの変更はこのルート配下の画面に適用される。



// 【ポイント】
// # ログインユーザー専用ページ向けの見た目・配置 を表示するコンポーネントであり、認証機能ではない。

// # ログイン状態を確認している間(認証) や 未ログイン状態でログインページへ遷移する直前にも表示される。

// # 現在、このコンポーネントは ヘッダー と ページの配置・レイアウトのみ を担当する。

// # ログイン状態の確認 と 診断に関するデータ取得 は 既存ページ側で行う。

// # 診断データへのアクセス権限の確認は 既存API側で行う。


// # `children` に渡される、React で表示できる内容の型を読み込む
import type { ReactNode } from "react";
// # 共通ヘッダーを読み込む
import SiteHeader from "@/components/ui/layout/SiteHeader";
import SiteFooter from "@/components/ui/layout/SiteFooter";


// # 受け取る children(既存ページ内容) の型を定義
type HistoryLayoutProps = {
  children: ReactNode
};


// # ヘッダーの下の領域に Children(既存ページ内容) を表示
export default function HistoryLayout({
  children,
}: HistoryLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="member" />

      <div className="flex-1">
        {children}
      </div>

      <SiteFooter />
    </div>
  );
}
