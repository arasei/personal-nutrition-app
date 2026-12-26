// web/app/_hooks/useSupabaseSession.ts


// 【全体の概要】
// # Supabase の session を取得・監視する認証用 共通hook

// # session の状態から、認証確認中・未ログイン・ゲスト・通常ユーザー・取得エラー を判定して呼び出し元へ返す。

// # 認証イベント を初回取得より先に監視し、遅れて返った古い初回取得結果で新しい状態を上書きしないようにしている。




// 【ポイント】
// # フロント側 で 認証情報・認証状態 を取得・監視する係

// # 呼び出し元のコンポーネントには、token として取得した認証情報(session) 返すことで使用

// # このフックを複数箇所で呼ぶと、それぞれがstateと監視を持つ。

// # 共通化しているのは処理であり、単一の共有stateではない。

// # session や token 全体を画面・ログへ出力しない。

// # session: 現在の ログイン情報・状態

// # token : session に含まれる access_token を取り出した値。
// - 各ページ や コンポーネントが認証状態を確認したり、認証が必要なAPIを呼び出したりするために使用する。

// # `token: access_token` : ログイン証明書

// # それぞれのコンポーネントで、認証情報を確認・取得する際に supabase.auth.getSession() を書く代わりに、このhook を使用することが目的。
// - 毎回認証情報を確認・取得の処理を書く必要がなくなる。

// 例.
// 結果ページで以下のように使うことで
// 「認証状態確認中(isLoading)・認証情報(token)」を取得し、使用可能

// const { token, isLoading} = useSupabaseSession();



// # tokenは独立したstateに保存せず、`session` から `access_token` を 取り出してコンポーネントに返す
// - sessionが存在しない場合はnullを返す

// 使用例.
// token: session?.access_token ?? null



// # API側の `getAuthenticatedUser.ts` では以下のように token を取り出している
// const authHeader = request.headers.get("Authorization");
// const token = authHeader?.replace("Bearer ", "").trim() ?? "";

// なので、フロント側でAPIを呼ぶときは、以下のように呼び出す(fetch時)必要がある
// headers: {
//   Authorization: `Bearer ${token}`,
// },




// 【この hook の利用例】
// const {
//   token,
//   isLoading,
//   authStatus,
//   isGuest,
//   isMember,
//   errorMessage,
// } = useSupabaseSession();

// # 注意
// - このフックを複数箇所で呼ぶと、それぞれがstateと監視を持つ。
// - 共通化しているのは処理であり、単一の共有stateではない。
// - session や token 全体を画面・ログへ出力しない。







// 【この hook を使用するコンポーネント側に返す認証状態ごとの 値とそれぞれの状態での画面表示・操作の可否 の 例】
// # loading : 認証確認中。
// - 認証が必要な操作(開始・終了・登録操作) や ゲスト作成 を実行しない。

// # error : 認証確認に失敗。
// - エラー案内を表示。ただし、未ログイン扱いと決めつけてゲスト作成を実行しない。

// # signedOut : 未ログイン。
// - ゲスト開始・新規登録の入口・通常ログイン・ゲスト作成 を表示し、実行可能。

// # guest : ゲストユーザー。
// - 診断・ゲスト向け案内・診断開始・利用終了・ を表示し、実行可能。
// - 新規登録の入口を表示、登録操作 と 通常ログイン入口 を表示できるが、実行不可。実行前にゲスト終了が必要。
// - ログアウトは表示しない。

// # member : 通常ユーザー。
// - 診断・診断開始・利用終了・履歴・新規登録の入口表示・ログアウト を表示し、実行可能。
// - 勝手にゲストに切り替えない。
// - ゲスト作成を実行しない。



// 【この hook を使用するコンポーネント側に返す値】
// # session :
// undefined = 認証情報を初回確認中
// null = sessionなし or 認証情報を初回取得失敗
// Session = sessionあり

// # isLoading : session が undefined の間だけ true

// # token : session.access_token。session がなければ null。

// # authStatus : loading / signedOut / guest / member / error

// # isGuest : authStatus が guest の場合だけ true

// # isMember : authStatus が member の場合だけ true

// # errorMessage : 取得失敗・ユーザー種別不明の案内。エラーがなければ null。




// 【ユーザー種別の判定】
// # session.user.is_anonymous === true : ゲスト

// # session.user.is_anonymous === false : 通常ユーザー

// # session があってもユーザー種別を識別できない場合は error

// # token の有無だけでは、ゲスト と 通常ユーザー を区別できない。

// # ユーザー種別が ゲストではないことだけを理由に、通常ユーザーとは判定しない。





"use client";


// # Supabase をブラウザ側で使うための設定ファイルを読み込む
import { supabase } from "@/lib/supabase/client";
// # Supabase が用意している Session という型を読み込む
// # Session は、ログイン中ユーザーの情報をまとめた型
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

// ### 認証確認の状態 と 確認できたユーザー種別
type AuthStatus = | "loading" | "signedOut" | "guest" | "member" | "error" ;

export const useSupabaseSession = () => {
  // ### session に 3つの状態(`undefined`・`null`・`Session`)を持たせて管理

  // # session の存在確認出来ても、ログイン済みの通常ユーザーの扱いとは限らない

  // # ゲスト か 通常ユーザーかどうかは is_anonymous で区別する
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // ### 認証取得エラーの状態を管理
  // # session 取得成功 or 取得失敗 かどうかは sessionError で区別する
  const [sessionError, setSessionError] = useState<string | null>(null);


  // ### 画面表示後に実行する処理(ログイン状態を確認する処理)
  useEffect(() => {

    // ### この useEffect が 有効 or 無効 を 表示・監視するフラグ
    // # 画面離脱後に、このhook の状態を更新しないためのフラグ
    // # session の 有無やログイン状態を表す変数ではない
    let isActive = true;

    // ### 認証イベント通知(session 確認 など) の 受信状況 を 表示・監視するフラグ
    // - 認証イベント 受信済み = true
    // - 認証イベント 受信なし or まだ受信していない = false
    // - nextSession が null になる通知 など も受信し、監視する

    // # 初回取得中に新しい認証イベントを受け取った場合、遅れて返ってきた初回取得結果で最新状態を上書きしない。

    // # 通信中の画面離脱・ログアウトなど により遅れて返ってきた初回取得結果で認証イベントから受け取った新しい状態を上書きしないため

    // # ログアウトなどで、nextSession === null の 通知を受信した場合 true になる

    let hasReceivedAuthEvent = false;

    // ### 認証状態の変更を監視処理
    // - 初回認証取得処理 より先に、認証状態の変更 の 監視 を開始する
    // - 初回認証取得処理中 の 変更も受け取れるようにするため
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // # この Effect が 無効の場合、状態を更新しない。処理中止。
      if (!isActive) {
        return;
      }

      // ### 認証イベントの通知を受信したこと を 表示・監視
      // - 新規session がある・null の場合 → それぞれ記録し監視する。
      // - 新規session がある場合 → その session を nextSession として記録し、更新する。
      // - 新規session がない場合 → nextSession は null となる。新規session は無い状態(null)へ記録し、更新する

      // # 初回取得した session よりも 新規session を取得している場合、更新し、nextSession として反映するために必要
      hasReceivedAuthEvent = true;

      // # 認証イベントで最新のsession の状態を受け取ったため、初回取得時のエラーは解除(null)する
      // - nextSession が null の場合、sessionなしの状態へ更新する
      setSessionError(null);
      setSession(nextSession);
    });


    const fetchInitialSession = async () => {
      try {
        // ### 認証取得処理
        // - Supabase に対して、「今ログイン中の session はありますか？」 と確認している
        // - ログインしている場合 → session が返る
        // - ログインしていない場合 → session は null になる
        const { data, error } = await supabase.auth.getSession();

        // ### 画面離脱後 or 認証イベント受信後 の 初回認証取得結果は使わない
        // - 古くなったsession で上書きしない
        // - 画面を離れた場合や、新規認証通知(新規session)をすでに受け取った場合 → 初回取得session で現在の状態を上書きしない
        if (!isActive || hasReceivedAuthEvent) {
          return;
        }

        // ### Supabase側 で session 取得に失敗した場合の処理
        // - 画面側では、利用できる session がない状態として扱う
        // - session 取得失敗エラーは、必ず未ログインという意味ではない
        if (error) {
          setSessionError("認証情報を確認できませんでした。");
          setSession(null);
          return;
        }

        setSessionError(null);
        // ### 認証取得結果(session) を state に 記録する
        // - session が存在し、取得できた場合 → session(ログイン情報) を state に保存
        // - session がなければ null とする(正常な未ログイン状態の処理)
        setSession(data.session);
      } catch {
        if (!isActive || hasReceivedAuthEvent) {
          return;
        }

        setSessionError("認証情報を確認できませんでした。");
        // ### 例外発生時も、初回確認中のままにしない
        // - sessionError を設定しているため、authStatus は error になる
        setSession(null);
      }
    };

    void fetchInitialSession();

    return () => {
      // ### 認証の監視を解除する
      // - 遅れて返ってきた初回認証取得結果 を 記録しない
      isActive = false;
      // ### この hook が 登録した認証の監視を解除する
      subscription.unsubscribe();
    };
  }, []);



  // ### session と sessionError の 現在の認証状態から ユーザー種別を識別する。
  // - authStatus・isGuest・isMember のために 別々のuseState を作成はしない
  // - session が変われば再レンダリングされ、そのsession から判定し直せるため

  // # session と 独立した別の useState を 増やさない。
  // 例.「session はログアウト済みなのに、isMember だけが true のまま」のような不整合を防ぐ。
  let authStatus: AuthStatus;
  let errorMessage: string | null = sessionError;

  // # 読み込み中
  // - 認証状態・情報 確認中
  if (session === undefined) {
    authStatus = "loading";
  // # エラー
  // - 認証情報取得失敗
  } else if (sessionError !== null) {
    authStatus = "error";
  // # サインアウト
  } else if (session === null) {
    authStatus = "signedOut";
  // # ゲスト
  } else if (session.user.is_anonymous === true) {
    authStatus = "guest";
  // # 通常ユーザー
  } else if (session.user.is_anonymous === false) {
    authStatus = "member";
  } else {
    // # ユーザー種別を確認できない場合は、通常ユーザーと決めつけない。
    // - 不明な状態を、通常ユーザーとして扱わないため
    authStatus = "error";
    errorMessage = "ユーザー種別を確認できませんでした。";
  }




  // ### この 共通hook を使う側に以下を返す

  // # session
  // - Session のオブジェクト・null・undefined のいずれか
  // - session が存在するかどうか

  // # isLoading
  // - ログイン状態を確認中かどうか
  // - 最初は session が undefined なので、「isLoading: true」になる
  // - Supabase から結果が返ってくると、session が null または Session になるので、「isLoading: false」になる

  // # token: session?.access_token ?? null,
  // - 認証が必要なAPIで使用できるように、session から access_token を取り出して返す。
  // - session が存在しない場合は null を返す。
  // - session と token を別々のstateで管理しない

  // # token: API に送るための token
  return {
    session,
    isLoading: session === undefined,
    token: session?.access_token ?? null,

    // ### 今後のゲスト対応で使用する認証情報

    // ### 利用する側でのそれぞれの役割
    // # authStatus
    // - session確認中・未ログイン・エラー を含めた全体の分岐

    // # isGuest
    // - ゲスト向け案内の表示

    // # isMember
    // - 通常ユーザー向けメニューの表示

    // # errorMessage
    // - 確認に失敗した場合の案内
    authStatus,
    isGuest: authStatus === "guest",
    isMember: authStatus === "member",
    errorMessage,
  };
};
