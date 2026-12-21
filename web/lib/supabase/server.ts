// web/lib/supabase/server.ts


// 【全体の概要】
// # サーバー側 (API Route側) で 使用する Supabaseクライアント を作成するための関数 コンポーネント

// # API Route側(サーバー側) で Supabase にアクセスするための共通クライアントを作成する関数 を定義しているコンポーネント

// # `token` を `Supabase` に確認し、ログイン中ユーザーを取得するために使用





// 【役割】

// # 定義
// - API Route側(サーバー側) で 使用する SupabaseClient
// - `createClientForServer()` をexportする。
// - 呼び出しごとに公開URLとanonキーを使い `createClient` の結果を返す。

// # 利用元・処理
// - `getAuthenticatedUser` が生成したクライアントへ `token` を渡し、Authのユーザー取得に利用する。
// - API の DB操作は別途Prisma経由で行う。

// # 確認点
// - 環境変数名はブラウザー用クライアントと共通。
// - 公開URL と anonキーでクライアントを作る。`getAuthenticatedUser` がそのクライアントの getUser(token) を呼ぶ
// - 独自のクライアントオプションはこのファイルにない。
// - APIが明示的に渡す `Bearer token` を追うと認証の流れを理解できる。



// 【ポイント】
// # `createClientForServer()` を呼び出すことで、サーバー側の処理に必要なクライアントを取得する。


// 【なぜ必要？】
// # サーバー側で ユーザー確認・認証処理 を行うために必要



import { createClient } from "@supabase/supabase-js";


export function createClientForServer() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
