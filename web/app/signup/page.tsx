// web/app/signup/page.tsx

// 【全体の概要】
// # 新規登録ページコンポーネント
// # 入口制御(AuthEntryGuard.tsx) 実行後、新規登録フォームで入力したメールアドレスとパスワードを受け取り、Supabase Auth に新しいユーザーを登録するページ
// - Supabase の管理画面でユーザーを手動作成するのではなく、/signup ページを作り、そこからユーザー登録するため
// # 登録フォームの入力・送信・成功／失敗表示を行う





// 【役割】
// # 入口・構成
// - `/signup` の`Client Component`。
// - `AuthEntryGuard destination="/signup"` の内側に `SignupForm` を置く。

// # 処理
// メールアドレス と パスワード を入力
// ↓
// `getSession()` で セッション不在 を確認
// ↓
// `signUp` を実行
// ↓
// 成功メッセージ を 設定し入力欄を空にする。
// HTML で 必須メール と パスワード の `minLength=6` を指定する。


// # 失敗時
// - 既存session や 確認失敗 は 再読み込みを案内する。
// - 登録エラー と 例外 を画面に表示し、送信ref と マウント状態 で 二重送信・古い応答 を抑止する。

// # 設定との関係
// - 成功時の文言は 本人確認メール を案内する実装。
// - 実際のメール確認設定・送信状況 は Supabase側の設定に依存し、このファイルだけでは確定できない。
// - 通常ユーザー状態になった場合の表示 は 外側のガードが決める。



// # SignupFormコンポーネント が入力・送信を担当

// # SignupPageコンポーネント が入口制御
// - SignupPageコンポーネント の 入口制御(AuthEntryGuard.tsx) で認証状態を確認し、認証状態が未ログインの場合だけ新規登録フォーム(SignupFormコンポーネント)を作成。

// # 新規登録フォームを表示

// # 画面に メールアドレス欄 と パスワード欄 を 表示・入力・入力内容送信・エラー表示

// # 入力欄の値・エラーメッセージ・ローディング状態 を useStateで管理(入力した内容を一時的に保存する)

// # 新規登録ボタンが押されたら handleSignup で supabase.auth.signUp() を実行する。

// # Supabase にメールアドレス と パスワード を送って登録する(Supabaseに「このメールアドレスとパスワードで新規登録してください」と 要求する)

// # 登録成功したら本人確認メールの案内 を表示
// - 本人確認完了後、成功ならユーザーはログインページからログインする。
// - 失敗ならエラーメッセージを表示する




// 【ポイント】

// # `signup/page.tsx` は 入口

// # 新規登録画面は `Client Component`

// # 認証の本体は `supabase.auth.signUp(...)` で行う

// # 新規登録フォーム入力、送信後に、届いたメールにて本人確認 を実行する(認証・認可の土台)

// # `client.ts` の `supabase` は、 ブラウザ側から `Supabase Auth` にアクセスするための共通窓口。
// - 新規登録画面では、 メール入力・パスワード入力し、 `supabase.auth.signUp(...)` でメールにて本人確認を行う流れ
// - その後、ログインフォーム・ページ で登録したメールアドレス・パスワード で ログイン可能。

// # `try` / `catch` / `finally` により新規登録通信中、認証失敗とは別のエラーが起きた場合の処理を追加

// # `required` による必須入力チェックを追加(空欄送信を防ぐ)




// # `signup/page.tsx`
// - メールアドレス・パスワード の管理
// - `Supabase Auth` へ新規登録を依頼
// - 成功・失敗メッセージを表示

// # `Button.tsx`
// - ボタンの見た目を統一



// # 新規登録する
// - Button
// - 認証処理を実行

// # ログインはこちら
// - Link
// - 補助的な画面移動

// # トップページへ戻る
// - Link
// - 補助的な画面移動





// 【新規登録の流れ】

// Next.js の signup/page.tsx
//   ↓
// Supabase client
//   ↓
// Supabase Auth
//   ↓
// auth.users にユーザー作成

// # ユーザーが、メールアドレス・パスワードを入力してボタンを押すと
// supabase.auth.signUp({
//   email,
//   password,
// });
// を実行
// これにより、SupabaseのAuth Usersにユーザーが作成される










// 【このファイル内の流れ】


// /signup にアクセス
//   ↓
// AuthEntryGuard で入口制御
//   ├─ 認証確認中 → 待機
//   ├─ 認証取得エラー → エラー表示
//   ├─ 通常ユーザー → 通常ユーザー向けの処理
//   ├─ 未ログイン
//   |       ↓
//   |     新規登録フォーム表示
//   |       ↓
//   |     メールアドレス入力 パスワード入力
//   |       ↓
//   |     新規登録ボタンを押す
//   |       ↓
//   |     requiredが空欄かチェック
//   |       ↓
//   |     handleSignup実行
//   |       ↓
//   |     supabase.auth.signUp() の中でSupabase Auth に email / password 送信(認証)
//   |       ↓
//   |     成功 → 届いた本人確認メールにて本人確認作業完了するよう案内する。(Confirm Emailが有効な運用を前提)
//   |     失敗 → エラーメッセージ(errorMessage)表示
//   |     登録済み → 「ログインはこちら」から /login へ移動
//   |     例外 → catch で共通エラー表示
//   |     最後 → finally でisLoading をfalseに戻す
//.  |
//   └─ ゲスト
//        ↓
//      GuestExitPanel
//        ├─ キャンセル → ゲスト継続
//        ├─ 失敗 → エラー表示、フォームは開かない
//        └─ 終了確認成功
//             ↓
//           同じ登録・ログインURLを読み直す
//             ↓
//           未ログインを確認してフォーム表示






"use client";

// # マウント管理・連打防止・入力値 の管理するための
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import Button from "@/components/ui/Button";
import Link from "next/link";
import ErrorMessage from "@/components/ui/ErrorMessage";
import Card from "@/components/ui/Card";
import SuccessMessage from "@/components/ui/SuccessMessage";
import LinkButton from "@/components/ui/LinkButton";
import SiteHeader from "@/components/ui/layout/SiteHeader";
import SiteFooter from "@/components/ui/layout/SiteFooter";
// # 認証状態による入口制御
import AuthEntryGuard from "@/components/auth/AuthEntryGuard";


// ### 新規登録用の入口制御 と 新規登録フォームの分離


// ### 新規登録用の入口制御(AuthEntryGuard)を配置
// # ゲスト終了を確認するまでは、新規登録フォームをマウントしないため
// # AuthEntryGuard.tsx にて 未ログイン確認後だけ SignupForm(新規登録画面) を表示する。
// # `SignupPage` と `SignupForm` を分けたことで、認証状態が ゲストなどの状態へ変わった場合に、フォームを取り外し、フォーム入力用state も破棄できる構成
export default function SignupPage() {
  return (
    <AuthEntryGuard destination="/signup">
      <SignupForm />
    </AuthEntryGuard>
  );
}


// ### 入力・送信を担当するフォームを定義

// ### フォーム入力値・処理状態 を管理

// # 入力値はフォームで管理する。
// - ゲスト状態などへ変化して取り外されると、入力用stateも破棄される。
function SignupForm() {

  // # メールアドレスの入力値 の状態を管理
  const [email, setEmail] = useState("");
  // # パスワードの入力値 の状態を管理
  const [password, setPassword] = useState("");

  // # 新規登録失敗時、表示するエラーメッセージを管理
  const [errorMessage, setErrorMessage] = useState("");
  // # 新規登録成功時、表示するメッセージ の状態を管理
  const [successMessage, setSuccessMessage] = useState("");
  // # 入力内容を送信中・読み込み中・ボタン無効化の表示 を管理
  const [isLoading, setIsLoading] = useState(false);

  // # フォームが現在マウントされているかの印を管理
  // - isMountedRef は、送信済みリクエストをキャンセルしない。
  // マウントされていない場合の状態更新を止めるためのもの
  const isMountedRef = useRef(false);
  // # フォーム送信処理実行中かどうかの印を管理
  // - 送信処理の重複を止めるため
  const inFlightRef = useRef(false);


  // ### フォームのマウント状態を管理する useEffect
  useEffect(() => {
    // # フォームがマウント時の処理
    // # 現在、マウントしている状態の印(true)にする
    isMountedRef.current = true;

    // # フォームがアンマウント時(取り外し時)の処理
    // # 取り外された場合、マウントしていない状態の印(false)にする
    return () => {
      isMountedRef.current = false;
    };
  }, []);


  // ### フォーム送信開始処理 と 直前確認

  // # フォーム送信時(新規登録ボタンを押した時)実行する処理。
  // - 引数はフォームイベント((e: React.FormEvent<HTMLFormElement>))
  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {

    // ### フォーム入力値 と マウント状態 管理

    // # フォーム送信時のページ再読み込みされるのを防ぐ
    e.preventDefault();

    // # フォームがマウントされていない(取り外し済み) or フォーム送信中 の場合、処理中止。
    if (!isMountedRef.current || inFlightRef.current) {
      return;
    }

    // # フォーム送信処理実行中の印をつける
    // - 送信処理の二重送信を防ぐため
    inFlightRef.current = true;

    // # 前回のエラーメッセージ表示を削除
    setErrorMessage("");
    // # 前回の新規登録成功案内メッセージを削除
    setSuccessMessage("");
    // # ボタンをフォーム送信中表示にする
    // - `登録中`表示にする
    setIsLoading(true);

    // ### 新規登録要求 と エラー処理

    try {

      // ### 現在の認証情報(session)が正しいかどうかチェック
      // # 入口制御実行後(AuthEntryGuard)に別タブなどでゲスト状態へ変わった場合にも可能な範囲でフォーム送信を止める確認処理

      // # 現在のsession(認証) を取得
      // - フォーム送信直前の session を取得し、確認
      const {
        data: { session: currentSession },
        error: sessionError,
      } = await supabase.auth.getSession();

      // # session(認証)取得中にマウント状態が変わった場合、処理中止
      if (!isMountedRef.current) {
        return;
      }

      // # session(認証)取得失敗 or すでに認証状態がある場合の エラー処理
      // - 再読み込みを案内し、新規登録要求を送らず処理中止
      if (sessionError || currentSession) {
        setErrorMessage("認証状態が変わったか、確認できませんでした。" + "再読み込みしてからお試しください。",);
        return;
      }


      // ### メールアドレス・パスワード を元に 新規登録要求・新規登録処理 を実行

      // # supabase.auth.signUp(...) で新規登録処理を行う
      // - Supabase Authに対して「このメールアドレスとパスワードで新規登録してください」と 新規登録要求
      const result = await supabase.auth.signUp({
        email: email,
        password: password,
      });

      // # 新規登録処理(supabase.auth.signUp)実行中にマウント状態が変わった場合、処理中止
      if (!isMountedRef.current) {
        return;
      }

      // # 返ってきたオブジェクトからerrorプロパティだけ取り出しerrorという変数に入れ、扱う。
      const error = result.error;

      // # 新規登録処理失敗の場合の エラー処理
      if (error) {

        console.error("新規登録に失敗しました:", error);

        // # 新規登録処理失敗の場合の エラーメッセージ・案内 表示
        setErrorMessage(
          "新規登録に失敗しました。入力内容をご確認のうえ、再度お試しください。",
        );
        return;
      }

      // # 新規登録処理成功の場合の 成功処理

      // # 新規登録処理成功の場合の 成功メッセージ・案内 表示
      // - 届いた本人確認メールにて本人確認作業完了するよう案内する。
      setSuccessMessage(
        "登録メールアドレス宛に本人確認メールをお送りいたしました。メール内のリンクからメールアドレスの確認をお願いいたします。"
      );
      // # 新規登録処理成功時、入力欄(メールアドレス欄・パスワード欄)を空にする
      setEmail("");
      setPassword("");

    // # 新規登録処理中の例外エラー処理
    } catch (error) {
      // # マウント状態が変わっていた場合、表示、更新を中止
      if (!isMountedRef.current) {
        return;
      }

      console.error("新規登録中に予期しないエラーが発生しました:", error);

      // # 利用者向けのエラー表示
      setErrorMessage(
        "新規登録中に予期しないエラーが発生しました。時間をおいて再度お試しください。"
      );
    // # try内の 新規登録処理成功・新規登録処理失敗・途中の return でも最後に必ず実行する処理
    } finally {
      // # フォーム送信処理実行中の印を解除する
      // - 重複実行防止のため
      // - 再試行可能状態にする
      inFlightRef.current = false;

      // # フォームがまだマウントされているか確認し、まだマウント状態の場合のみ送信中状態(新規登録中状態)を解除する
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };


  // ### 新規登録フォーム・ページの表示

  return (
    <div className="flex min-h-screen flex-col">
      {/* # 新規登録ページ専用のヘッダー */}
      <SiteHeader variant="signup" />

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header>
          <p className="text-sm font-medium text-muted">
            Nutriflecta
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            新規登録
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted">
            アカウントを作成して、栄養診断を利用できます。
          </p>
        </header>

        {/*
          # 入力フォーム
          - ひとまとまりの入力エリア(メールアドレス・パスワード)
          - 新規登録ボタンを押した時にフォームの内容を送信し、"handleSignup" を呼び出し、新規登録処理を実行。

          # htmlFor と id を メールアドレスに追加することで、label と input を "email" という名前で紐づけることができる
          「メールアドレス」という文字をクリック
          ↓
          メールアドレス入力欄にカーソルが入る
        */}
        <Card className="mt-8">
          <form
            onSubmit={handleSignup}
            className="space-y-5"
          >
            {/* # メールアドレス入力欄 */}
            <div className="space-y-2">
              <Label htmlFor="email">
                メールアドレス
              </Label>

              {/*
                # required : 入力必須項目
                # ブラウザー標準の入力検証。
                # requiredによる未入力、type="email"による形式の不備がある場合は、
                通常のフォーム送信を止め、ブラウザーが入力案内を表示する。
                - この検証自体はerrorMessageを設定しない。
              */}
              <Input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="example@example.com"
              />
            </div>


            {/* # パスワード入力欄 */}
            <div className="space-y-2">
              <Label htmlFor="password">
                パスワード
              </Label>

              {/*
                # required : 入力必須項目
                - requiredによって未入力を、minLengthによって入力されたパスワードの最小文字数を検証する。
                # 条件を満たさない場合、ブラウザーが通常のフォーム送信を止める。
                # この検証自体はerrorMessageを設定しない。

                # autoComplete : 入力欄の用途、自動入力可能
                - signup(新規登録) の場合
                new-password : 新しく作るパスワード
                - login(ログイン) の場合
                current-password : 既に登録済みのパスワード
              */}
              <Input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="6文字以上で入力"
              />
            </div>

            {/*
              # アプリの処理で設定したエラー表示(session確認失敗・認証、登録処理の失敗・例外 etc)
              # required などのブラウザー標準の入力案内とは別に扱う。
              # error を受け取った場合だけ {errorMessage} を表示
              - errorMessage が空文字の場合、表示しない。
            */}
            {errorMessage && (
              <ErrorMessage>
                {errorMessage}
              </ErrorMessage>
            )}

            {/* # 成功表示 */}
            {/*
              # successMessage が空 の場合
              - 何も表示しない

              # successMessageが存在 する場合
              - successMessage を表示
              - StatusMessage の success形式 を使用
              - role="status" を付ける

            */}
            {successMessage && (
              <SuccessMessage>
                {successMessage}
              </SuccessMessage>
            )}

            {/* # 新規登録ボタン */}
            {/*
              # disabled={isLoading}
              - 通信中はボタンを無効化する
              - isLoading が true の時、disabled を有効にする(二重送信防止)
              # type="submit"
              - フォーム送信
            */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? "登録中..." : "新規登録する"}
            </Button>
          </form>
        </Card>

        {/*
          # ログインページ(/login)への遷移リンク
          - 既存アカウントを持つ人が新規登録ページからログインページへ移動できるように
          - 「ログインはこちら」は文章の一部なので、通常の Link を使用する
        */}
        <p className="mt-6 text-center text-sm text-muted">
          すでにアカウントをお持ちの方は{" "}
          <Link
            href="/login"
            className="whitespace-nowrap rounded-sm font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            ログインはこちら
          </Link>
        </p>

        {/*
          # トップページ(/)への遷移リンク
          - 「トップページへ戻る」は単独で配置するページ移動のため、LinkButton を使用する
        */}
        <div className="mt-3 text-center">
          <LinkButton
            href="/"
            variant="text"
          >
            トップページへ戻る
          </LinkButton>
        </div>
      </main>

      {/* # 共通のページフッター */}
      <SiteFooter />
    </div>
  );
}
