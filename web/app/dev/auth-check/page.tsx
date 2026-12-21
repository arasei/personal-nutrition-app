// web/app/dev/auth-check/page.tsx

// 【全体の概要】
// # 開発環境でのみ表示する 開発用 の 認証・API確認 パネル(`AuthCheckPanel.tsx`) の 配置・レイアウト を担当する ページ


// 【ポイント】
// # 開発者 が 認証・APi確認 の 検証 に使う画面。

// # 開発環境以外では、`notFound()` を呼び、表示しない。

// # 開発用の認証・API確認パネル を 開発環境・開発者 でのみ表示し、使用する。

// # 認証・API確認パネル を 開発サーバー限定で表示し、検証するページ

// # ユーザーには見せない、使用させない。

// # このページでは 「誰がアクセスしたか」ではなく「どの環境で動いているか」を確認している。
// - 環境による表示制限 と 利用者の権限によるアクセス制御は別物。

// # 以下の条件を指定し、開発環境・開発者 限定で表示する。
// `process.env.NODE_ENV !== "development"`

// - NODE_ENV が development の場合のみ表示する。
// - アクセスした利用者が開発者がどうかを判定しているわけではない。

// # 個人の開発者権限 を 判定する処理はない。

import { notFound } from "next/navigation";
import AuthCheckPanel from "./AuthCheckPanel";

export const dynamic = "force-dynamic";

export default function AuthCheckPage() {
  // # 匿名認証 や API確認の操作を、開発サーバーでだけ利用する。
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <AuthCheckPanel />;
}
