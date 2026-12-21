// web/lib/supabase/client.ts

// 【全体の概要】
// # ブラウザー側(Client Component側) で 使用する Supabase の クライアント コンポーネント。
// # Client Component側(ブラウザ側) で Supabase にアクセスするための 作成済み 共通クライアント関数 を定義しているコンポーネント




// 【役割】

// # 定義
// - Client Component側(ブラウザ側) で使用する `SupabaseClient`
// - `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` で `createClient` し、`supabase` を exportする。

// # 利用元
// - セッションフック・ログイン・新規登録・ゲスト開始・ゲスト終了・通常ログアウト・開発用確認パネル。
// - 各部品が同じexportを参照する。

// # 設定・失敗時
// - 環境変数に非nullアサーションを付けているが、これは実行時の設定存在を検証するコードではない。
// - 独自のクライアントオプション・初期化エラー表示はこのファイルに定義されていない。
// - 実際の接続先は環境変数の設定に依存する。


// 【ポイント】
// # `lib/supabase/client.ts` で定義し、公開している `supabaseClient` は `supabase` にて作成済みの共通クライアント関数

// # 作成したクライアントを supabase という名前で export し、各ページやコンポーネントから import して使用するコンポーネント。。


// 【なぜ必要？】
// # ログイン状態 を 確認(tokenを元にユーザー情報を確認)
// # クライアント側でのログインやsession取得に必要
// # API側では `supabase.auth.getUser(token)` を使って、`token`から認証済み(ログイン済み)ユーザー情報を取得するために必要


import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
