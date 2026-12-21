// web/app/diagnosis/step/layout.tsx



// 【全体の概要】
// # 質問画面の外枠・配置 と 読み込み境界 のコンポーネント




// 【役割】
// # 入口・入力
// - `/diagnosis/step/[step]` を包む Server Component。
// - `DiagnosisStepLayout` が `children: ReactNode` を受け取る。

// # 描画
// - 画面高以上の縦並びコンテナーに `SiteHeader variant="diagnosis"`・`flex-1` の本文領域・`SiteFooter` を配置する。
// - 子ページが本文の内容を決める。

// # 関連・変更の影響
// - ヘッダーに指定した variant は共通部品への表示指定。
// - 認証 と データアクセスの判定はページ・API側にある。
// - 外枠 や ヘッダーの変更はこのルート配下の画面に適用される。

// # 読み込み
// - 本文を `Supabase` で包み、待機中は`PageLoading` の「診断画面を読み込み中...」を表示する。
// - 質問API の取得待ちは子ページ側でも扱う。



// 【ポイント】
// # 診断質問ページ専用ヘッダー表示・ページ内容の全体配置 を担当し、認証機能は持たない。

// # このレイアウトはヘッダーとページの配置のみを担当する

// # ログイン確認 と 質問データ取得 は既存の質問ページ側で行う

// # データへのアクセス権限の確認は既存API側で行う
// - API通信中の表示は、既存ページの `isLoading` で管理する
// - このファイル内の `PageLoading` は `useSearchParams()` による描画の待機状態を表している

// # `SiteHeader` は `Suspense` の外側にあるため、内側が待機表示に切り替わっても、ヘッダーはその切り替え対象にならない。





// # 渡される children(既存のページ) を Reactで表示するための 型 を読み込む
import { Suspense, type ReactNode } from "react";
// # 共通ヘッダーを読み込む
import SiteHeader from "@/components/ui/layout/SiteHeader";
import { PageLoading } from "@/components/ui/PageLoading";
import SiteFooter from "@/components/ui/layout/SiteFooter";




// # 受け取る children(既存ページ内容) の型を定義
type DiagnosisStepLayoutProps = {
  children: ReactNode;
};


// # Suspense を追加する理由
// - 質問側では `useSearchParams()` を使用しているため、その描画を受け止める境界を用意しています。
// - API通信があるから、という理由では無い。


// # <Suspense>...</Suspense>
// - 内側のコンポーネントが、Suspense に対応した仕組みによって描画を一時停止した場合、その待機を受け止める境界
// - 全ての非同期処理を自動的に待ってくれるものではない

// # fallback={...}
// - 内側のコンポーネントをまだ表示できないとき、代わりに表示する内容


// # <PageLoading message="..."/>
// - useSearchParams() による描画の待機状態中のメッセージ表示


// # 質問画面の全体の 表示・配置
// - 診断質問ページ専用ヘッダー表示・ページ内容の配置
// - ヘッダーの下の領域に Children(既存ページ内容) を表示
export default function DiagnosisStepLayout({
  children,
}: DiagnosisStepLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* # 診断質問ページ専用ヘッダー表示 */}
      <SiteHeader variant="diagnosis" />

      <div className="flex-1">
        <Suspense
          fallback={<PageLoading message="診断画面を読み込み中..." />}
        >
          {/* # 既存のページを質問画面に表示 */}
          {children}
        </Suspense>
      </div>

      {/* # フッター表示 */}
      <SiteFooter />
    </div>
  );
}
