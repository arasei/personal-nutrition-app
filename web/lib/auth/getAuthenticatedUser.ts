// web/lib/auth/getAuthenticatedUser.ts

// 【全体の概要】
// # API へのリクエストから認証情報を確認し、認証された利用者を取得するための共通関数
// - API共通 の token検証 関数
// - 今ログインしているユーザーが誰かを取得するため
// - API Route に送られてきた Authorization header から token(access_token) を取り出し、
// Supabase Auth で token(access_token) を検証してログイン中ユーザーを返すサーバー側で使う認証チェック用の共通関数






// 【役割】

// # 入口・入力
// - 各診断APIが `getAuthenticatedUser(request)` を呼ぶ。
// - サーバー側で動く。

// # 処理
// - `Authorization`ヘッダーから `Bearer ` を replaceし、trimした値 を token として取り出す。
// - `createClientForServer()` を呼び、`supabase.auth.getUser(token)` でユーザーを取得する。

// # 戻り値
// - 成功は `{ user, error: null }`。
// - 取得エラー ・ ユーザー不在は `{ user: null, error: "UNAUTHORIZED" }`。
// - HTTPレスポンス は 各routeが作る。
// - 例外が投げられた場合は 各route の catchへ進む。

// # 関連
// - 診断所有者・ゲストの閲覧可能範囲・進捗の照合 は 戻り値のuserを使って各APIで行う。
// - ヘッダーの厳密な書式検査 を 独立して行う処理は現実装にない。











// 【ポイント】
// # API側 で使用する共通の 認証処理係

// # 各APIで本人確認の処理を共通化するために使用する。

// # 取得した診断データ閲覧できるかどうかの権限確認は、各APIの処理で別途行う。

// # API側で `Supabase auth.getUser(token)` により `Authorization header` から `token(access_token)` を 受け取り、
// `Supabase Auth` で検証して `user` を取得する
// - フロント側 から API に送られてきた `token` を検証し、`token` が 本物かどうかを本人確認する。
// - `token` を 検証後、ログイン中ユーザーを取得する

// # このコンポーネントでは token を検証してユーザーを取得する処理を行う。
// - 取得 や 保存 を許可してよいかを判断する処理・診断の所有者確認 などの 許可する処理 は 各API側で行う

// # `lib` は、「アプリ全体で使い回す共通処理」(画面そのものではない認証関連の共通処理)を置く場所

// # `getAuthenticatedUser.ts` はDBに確認しているのではなく `Supabase Auth` に 確認している。
// - Prisma のテーブル確認(DB確認)は、その後の各 `route.ts` で行う





// 【このファイル内の流れ】

// フロント側でそれぞれページ(xxx/page.tsx)を開く
//   ↓
// useSupabaseSession()
//   ↓
// `web/app/_hooks/useSupabaseSession.ts`
//   ↓
// ログイン情報・状態(session) と ログイン証明書(token) を取得
//   ↓
// フロント側でAPI(`xxx/route.ts`) を fetch
//   ↓
// `xxx/route.ts`
//   ↓
// getAuthenticatedUser(request)
//   ↓
// `web/lib/auth/getAuthenticatedUser.ts`
//   ↓
// Authorization header を取得
//   ↓
// Bearer を取り除いて token を取り出す
//   ↓
// Supabase auth.getUser(token)
//   ↓
// 成功なら user を API側(`xxx/route.ts`) に返す
//   ↓
// 失敗なら UNAUTHORIZED を API側(`xxx/route.ts`)に返す
//   ↓
// 各 `route.ts` で
// Prisma DB で user.id と diagnosisId を使って本人データかを確認する
//   ↓
// API側(`route.ts`) からフロント(`xxx/page.tsx`)に返す





// 【全体の流れ】

// ### フロント側

// フロント側でそれぞれページ(xxx/page.tsx)を開く
//   ↓
// useSupabaseSession()
//   ↓
// web/app/_hooks/useSupabaseSession.ts
//   ↓
// Supabaseから session を取得
//   ↓
// session.access_token を token として保存する
//   ↓
// フロント側に ログイン情報・状態(session) と ログイン証明書(token) を返す
//   ↓
// フロント側で fetch で  xxx/route.ts を呼び出し、headers に Authorization: Bearer ${token} を付けて、API側 に送る
//   ↓
// xxx/route.ts
//   ↓
// getAuthenticatedUser(request)
//   ↓
// web/lib/auth/getAuthenticatedUser.ts で処理を行い、API側(xxx/route.ts)に返す
//   ↓
// API側(route.ts) からフロント(xxx/page.tsx)に返ってくる


// ### API側

// フロント側で fetch で  xxx/route.ts を呼び出す
//   ↓
// xxx/route.ts
//   ↓
// getAuthenticatedUser(request)
//   ↓
// web/lib/auth/getAuthenticatedUser.ts
//   ↓
// Authorization header を取得
//   ↓
// Bearer を取り除いて token を取り出す
//   ↓
// Supabase auth.getUser(token)
//   ↓
// 成功なら user を API側(xxx/route.ts) に返す
// or
// 失敗なら UNAUTHORIZED を API側(xxx/route.ts)に返す
//   ↓
// 各 route.ts で
// Prisma DB で user.id と diagnosisId を使って本人データかを確認する
//   ↓
// API側(route.ts) からフロント(xxx/page.tsx)に返す


// # サーバー側で使う`Supabase`クライアント作成関数を読み込む
import { createClientForServer } from "@/lib/supabase/server";
// # `Supabase` のログインユーザー情報を読み込み
import type { User } from "@supabase/supabase-js";


// # 認証に成功した時の戻り値の型 を定義
type AuthSuccess = {
  user: User;
  error: null;
};

// # 認証に失敗した時の戻り値の型 を定義
type AuthFailure = {
  user: null;
  error: "UNAUTHORIZED";
};

// # この関数(`AuthResult`)は 成功結果 or 失敗結果 のどちらかを返すということを指定する型 を定義
export type AuthResult = AuthSuccess | AuthFailure;


// # `Promise<AuthResult>` : 非同期処理が終わったら `AuthResult` を返す
export async function getAuthenticatedUser(
  request: Request
): Promise<AuthResult> {
  // # `request` により、フロント から API に 送られてきた `Authorization header` を取得
  // - `Authorization: Bearer <access_token>` の形を想定する
  const authHeader = request.headers.get("Authorization");
  // # `Authorization header` から `Bearer`の部分を取り除いて `access_token`(例.abc123) だけを取り出す
  // # `Authorization header` がない場合、空文字になる
  // # `.trim()` で前後の空白を消す
  const token = authHeader?.replace("Bearer ", "").trim() ?? "";

  // # サーバー側で API Route用 の Supabaseクライアント作成
  // - `Supabase` で `token` を検証し、ログイン中ユーザーを取得するため
  const supabase = createClientForServer();

  // # `token` を `supabase` に渡して `token` から ログイン中ユーザー情報を確認し、取得(ログイン中かどうか)(認証処理本体)
  // - Prisma DB確認はしていない。
  // - `Supabase Auth` に `token` を確認している処理
  // - `token` が正しければ `user` が返る
  // - `token` が空・不正・期限切れの場合 `error` or `!user` が返ってくる。
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  // # `token` が無い・不正・期限切れの場合 は 未ログイン扱い
  // - ユーザー取得失敗(errorがある) or 未ログイン(userが無い)の場合 は 認証処理が失敗した結果を各APIに返す。API処理を中止させるため。
  // - 未ログインのままこのAPIを使わせないため
  // - エラーのレスポンス は 各APIごと に違うためこの関数内では NextResponse.json(...) は返さない。
  if (error || !user) {
    return {
      user: null,
      error: "UNAUTHORIZED",
    };
  }

  // # 認証成功として、ログイン中ユーザーを返す
  // - API側では、この `user.id` を使って本人確認をするため
  // - 共通関数では `user` を返すだけ
  // - エラーレスポンスは各APIで作成する
  return {
    user,
    error: null,
  };
}
