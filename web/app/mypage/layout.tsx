// web/app/mypage/layout.tsx


// 【全体の概要】
// # マイページの共通外枠(レイアウト・配置)。

// # マイページ に 共通表示する `ログインユーザー専用共通ヘッダー` と 表示内容のレイアウト・配置



// 【役割】
// # 入口・入力
// - `/mypage` を包む `Server Component`。`MypageLayout` が `children: ReactNode` を受け取る。

// # 描画
// - 画面高以上の縦並びコンテナーに `SiteHeader variant="member"`・`flex-1` の本文領域・`SiteFooter` を配置する。
// - 子ページが本文の幅や内容を決める。

// # 関連・変更の影響
// - ヘッダーvariant は 共通部品への表示指定。
// - 認証 と データアクセスの判定 は ページ・API側にある。
// - 外枠(レイアウト・配置) や ヘッダーの変更 は このルート配下の画面に適用される。


// 【ポイント】
// # マイページ(ログインユーザー専用)の見た目を表示するものであり、認証機能ではない。

// # ログイン状態(認証)を確認している間 や 未ログインでログインページへ遷移する直前にも表示される

// # このページの レイアウト は ヘッダー と ページの配置のみを担当する

// # ログイン状態(認証)の確認 と データ取得 は既存ページ側で行う

// # データへのアクセス権限の確認 は 既存API側で行う




// # `children` に渡される内容 を React で表示できる内容の型を読み込む
import type { ReactNode } from "react";
// # 共通ヘッダーを読み込む
import SiteHeader from "@/components/ui/layout/SiteHeader";
import SiteFooter from "@/components/ui/layout/SiteFooter";

// # 受け取る children(既存ページ内容) の型を定義
type MypageLayoutProps = {
  children: ReactNode;
};


// # ヘッダーの下の領域に Children(既存ページ内容) を表示
export default function MypageLayout({
  children,
}: MypageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* # ログインユーザー向けのヘッダー表示 */}
      <SiteHeader variant="member" />

      <div className="flex-1">
        {children}
      </div>

      <SiteFooter />
    </div>
  );
}
