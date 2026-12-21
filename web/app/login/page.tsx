// web/app/login/page.tsx

// 【全体の概要】
// # 利用者が入力した メールアドレス・パスワード を 使用してログイン処理を実行する ログインページ

// # ログインフォーム が 入力した メールアドレス と パスワード を受け取り、
// SupabaseSession で 認証(token)状態 を 確認できれば ログイン状態を作る。そして、入口制御(AuthEntryGuard.tsx) 実行し、成功時 に マイページ(/mypage)へ 遷移する。

// # ログインフォーム の 入力・送信・失敗表示 を行う




// 【役割】
// # 入口・構成
// - `/login` の Client Component。
// - `LoginPage` が `AuthEntryGuard destination="/login"` で `LoginForm` を包む。

// # 処理
// メールアドレス と パスワード を入力
// ↓
// `getSession()` で 現在の状態を再確認
// ↓
// session 無しの場合に `signInWithPassword` を実行。
// 成功後の通常ユーザー状態をガードが検知し、マイページへ遷移する。

// # 入力 と 失敗時
// - メール形式 と 必須条件 はHTML入力属性で指定する。
// - `email_not_confirmed` には確認メールの案内、それ以外の認証エラーには入力内容の案内、例外には共通メッセージを表示する。
// - 送信時に 既存session or 取得エラー がある場合は再読み込みを案内する。

// # 状態管理
// - 送信中フラグ と ref で重複送信を防ぎ、アンマウント後の応答を反映しない。
// - ゲスト終了処理は `AuthEntryGuard` と `GuestExitPanel` にある。

// # LoginFormコンポーネント が入力・送信を担当

// # LoginPageコンポーネント が入口制御
// - LoginPageコンポーネント の 入口制御(AuthEntryGuard.tsx) で認証状態を確認し、認証状態が未ログインの場合だけログインフォーム(LoginFormコンポーネント)を作成。

// # ログインフォームを表示

// # 画面にメールアドレス欄とパスワード欄を表示・入力・入力内容送信・エラー表示

// # 入力欄の値・エラーメッセージ・ローディング状態を `useState` で管理(入力した内容を一時的に保存する)

// # ログインボタンが押されたら `handleLogin` で `supabase.auth.signInWithPassword()` を実行する
// - Supabase にメールアドレスとパスワードを送って認証する(Supabase に「この人は正しいユーザーですか？」と確認する)
// - 成功なら画面遷移、失敗ならエラーメッセージを表示する






// 【ポイント】
// # `login/page.tsx` は 入口

// # ログイン画面は `Client Component`

// # 認証の本体は `supabase.auth.signInWithPassword(...)` で行う

// # ログイン画面の後に、API側で「ログイン済み本人か」を確認する(認証・認可の土台)

// # `client.ts` の `supabase` は、 ブラウザ側から `Supabase Auth` にアクセスするための共通窓口。
// - ログイン画面では、 メール入力・パスワード入力し、 supabase.auth.signInWithPassword(...) で認証を行う流れ
// その後、ログイン状態を今後使うことで、 診断開始API で `userId` を `body` から受け取らない セッションから `user` を取得する 他人の `diagnosisId` を使えないようにする

// # `try` / `catch` / `finally` によりログイン通信中、認証失敗とは別のエラーが起きた場合の処理を追加

// # `required` による必須入力チェックを追加(空欄送信を防ぐため)

// # ログイン後の認証状態は useSupabaseSession を通じて確認・管理する。

// # 認証状態に応じたマイページへの画面遷移は `AuthEntryGuard` が担当する。

// # ログイン処理 と ログイン後の画面遷移 を担当するものは異なる。

// # login/page.tsx : ログイン処理を実行する。

// # Supabase Auth : ログインを処理する。

// # useSupabaseSession : 認証状態を管理する。

// # AuthEntryGuard : 認証状態に応じて画面を移動する。


// # ログインする
// - Button
// - 認証処理を実行

// # 新規登録はこちら
// - Link
// - 補助的な画面移動

// # トップページへ戻る
// - Link
// - 補助的な画面移動



// # useState
// - 入力値 や 表示状態 を JavaScript側で持ち、管理するためのもの
// - email に メールアドレスを保存・password にパスワードを保存 して、入力するたびにstateを更新
// - ボタンを押したときに `Supabase` へ渡すため

// # onSubmit
// - フォーム送信時に処理を動かす
// - ボタンを押した時に `Supabase Auth` へログイン要求を送る
// ログイン画面は、見た目だけでは意味がなく、ボタン押下で認証処理を呼ぶところまでが本体のため

// # preventDefault()
// - フォーム送信時、ページ再読み込み防止

// # supabase.auth.signInWithPassword()
// - 認証の本体
// - `Supabase` にログイン要求を送る

// # if (error) return;
// - 失敗時時、ログインさせない
// - `error` があればエラーメッセージ表示・無ければ成功とし、マイページへ遷移

// # finally
// 最後に必ずやる処理

// # required
// - 空欄送信防止

// # disabled={isLoading}
// - ローディング状態を入れる
// - 二重送信防止



// # `login/page.tsx`
// - ログイン処理・入力値・エラー表示 を担当する

// # `Button.tsx`
// - ボタンの共通デザイン を担当する










// 【このファイル内の流れ】


// /login にアクセス
//   ↓
// AuthEntryGuard で入口制御
//   ├─ 認証確認中 → 待機
//   ├─ 認証取得エラー → エラー表示
//   ├─ 通常ユーザー → 通常ユーザー向けの処理
//   ├─ 未ログイン
//   |       ↓
//   |     ログインフォーム表示
//   |       ↓
//   |     メールアドレス入力 パスワード入力
//   |       ↓
//   |     ログインボタンを押す
//   |       ↓
//   |     requiredが空欄かチェック
//   |       ↓
//   |     handleLogin実行
//   |       ↓
//   |     supabase.auth.signInWithPassword() の中でSupabase Auth に email / password 送信(認証)
//   |       ↓
//   |     成功 → 次のページ(/mypage)へ移動
//   |     失敗 → エラーメッセージ(errorMessage)表示
//   |     未登録 → 「新規登録はこちら」から /signup へ移動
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




// login/page.tsx は Client Component
//          ↓
// client.ts から supabase を読む
//          ↓
// supabase.auth.signInWithPassword(...) を実行
//          ↓
// ログイン成功/失敗を分ける







"use client";

import { useEffect, useRef, useState } from "react";
// # クライアント側用のSupabaseインスタンスを読み込む
import { supabase } from "@/lib/supabase/client";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
import Card from "@/components/ui/Card";
import LinkButton from "@/components/ui/LinkButton";
import SiteHeader from "@/components/ui/layout/SiteHeader";
import SiteFooter from "@/components/ui/layout/SiteFooter";
// # ログイン用の認証状態に応じた入口制御
import AuthEntryGuard from "@/components/auth/AuthEntryGuard";
import { useSupabaseSession } from "../_hooks/useSupabaseSession";


// ### ログイン用の入口制御 と ログインフォームの分離


// ### ログイン用の入口制御(AuthEntryGuard)を配置
// # ゲスト終了を確認するまでは、ログインフォームをマウントしないため
// # AuthEntryGuard.tsx にて 未ログイン確認後だけ LoginForm(ログイン画面) を表示する。
// # `LoginPage` と `LoginForm` を分けたことで、認証状態が ゲストなどの状態へ変わった場合に、フォームを取り外し、フォーム入力用state も破棄できる構成
export default function LoginPage() {
  return (
    <AuthEntryGuard destination="/login">
      <LoginForm />
    </AuthEntryGuard>
  );
}


// ### 入力・送信を担当するフォームを定義

// ### フォーム入力値・処理状態 を管理

// # 入力値はフォームで管理する。
// - ゲスト状態などへ変化して取り外されると、入力用stateも破棄される。
function LoginForm() {

  // # メールアドレスの入力値 の状態を管理
  const [email, setEmail] = useState("");
  // # パスワードの入力値 の状態を管理
  const [password, setPassword] = useState("");

  // # ログイン失敗時、表示するエラーメッセージを管理
  const [errorMessage, setErrorMessage] = useState("");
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


  // ### フォーム送信開始処理 と直前再確認

  // # フォーム送信時(ログインボタンを押した時)実行する処理。
  // - 引数はフォームイベント((e: React.FormEvent<HTMLFormElement>))
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {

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
    // # ボタンをフォーム送信中表示にする
    // - `ログイン中`表示にする
    setIsLoading(true);

    // ### ログイン要求 と エラー処理

    try {

      // ### 現在の認証情報(session)が正しいかどうかチェック
      // # 入口制御実行後(AuthEntryGuard.tsx)に別タブなどでゲスト状態へ変わった場合にも可能な範囲でフォーム送信を止める確認処理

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
      // - 再読み込みを案内し、ログイン要求を送らず処理中止
      if (sessionError || currentSession) {
        setErrorMessage(
          "認証情報が変わったか、確認できませんでした。" + "再読み込みしてからお試しください。",
        );
        return;
      }

      // ### メールアドレス・パスワード を元に ログイン要求・ログイン処理 を実行

      // # supabase.auth.signInWithPassword(...) でログイン処理を行う。
      // - Supabase Auth に対して「このメールアドレスとパスワードでログインできますか？」と ログイン要求
      const result = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      // # ログイン処理(supabase.auth.signInWithPassword)実行中にマウント状態が変わった場合、処理中止
      if (!isMountedRef.current) {
        return;
      }

      // # 返ってきたオブジェクトからerrorプロパティだけ取り出しerrorという変数に入れ、扱う。
      const error = result.error;
      
      // # ログイン処理失敗の場合の エラー処理
      if (error) {

        console.error("ログインに失敗しました:", error)

        // # ログイン処理失敗の場合の エラーメッセージ・案内 表示(新規登録時、メール確認未完了の場合)
        // - 以前、新規登録フォームにて登録情報を入力し送信済みだが、登録確認メールにて確認処理を行なっていない場合のエラー表示
        // - 確認メールにて確認処理を実行することを案内

        // # error.code
        // - `code` はプログラムが、何のエラーなのかを判断するための値
        if (error.code === "email_not_confirmed") {
          setErrorMessage(
            "メールアドレスの確認が完了していません。確認メールをご確認ください。",
          );
          return;
        }
        // # ログイン処理失敗の場合の エラーメッセージ・案内 表示(新規登録時、メール確認完了済みの場合)
        // - 以前に新規登録情報送信・登録確認メールにて確認処理 完了後、
        // 登録した内容と入力したメールアドレス or パスワードが不一致 etc の場合のエラー表示
        setErrorMessage(
          "メールアドレスまたはパスワードが正しくありません。",
        );
        return;
      }
      // # ログイン処理成功時は、ログイン後の認証状態を AuthEntryGuard.tsx が受け取り、マイページへ遷移する構成。

      // ### ログイン成功時の流れ
      // # signInWithPassword に成功
      // ↓
      // # 共通hook が `member` を受け取る。
      // ↓
      // # AuthEntryGuard が LoginForm を取り外す。
      // ↓
      // # AuthEntryGuard の Effect が /mypage へ遷移する。


    // # ログイン処理中の例外のエラー処理
    } catch (error) {
      // # マウント状態が変わっていた場合、表示、更新を中止
      if (!isMountedRef.current) {
        return;
      }

      console.error("ログイン中にエラーが発生しました:", error);

      // # 利用者向けのエラー表示
      setErrorMessage(
        "ログイン処理中にエラーが発生しました。時間をおいて再度お試しください。"
      );
    // # try内の ログイン処理成功・ログイン処理失敗・途中の return でも最後に必ず実行する処理
    } finally {
      // # フォーム送信処理実行中の印を解除する
      // - 重複実行防止のため
      // - 再試行可能状態にする。
      inFlightRef.current = false;

      // # フォームがまだマウントされているか確認し、まだマウント状態の場合のみ送信中状態(ログイン処理中状態)を解除する
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };


  // ### ログインフォーム・ページの表示

  return (
    <div className="flex min-h-screen flex-col">
      {/* # ログインページ専用のヘッダー */}
      <SiteHeader variant="login" />

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header>
          <p className="text-sm font-medium text-muted">
            Nutriflecta
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            ログイン
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted">
            アカウントにログインして、栄養診断を利用できます。
          </p>
        </header>

        {/*
          # 入力フォーム
          - ひとまとまりの入力エリア(メールアドレス・パスワード)
          - ログインボタンを押した時にフォームの内容を送信し、`handleLogin` を呼び出し、ログイン処理を実行。

          # htmlFor と id を メールアドレスに追加することで、label と input を `email` という名前で紐づけることができる
          「メールアドレス」という文字をクリック
          ↓
          メールアドレス入力欄にカーソルが入る
        */}
        <Card className="mt-8">
          <form
            onSubmit={handleLogin}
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
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                - requiredによって、未入力での通常のフォーム送信を止める。

                # 入力案内はブラウザーが表示し、errorMessageとは別に扱う。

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
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="パスワードを入力"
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

            {/* # ログインボタン */}
            {/*
              # disabled={isLoading}
              - 送信中はボタンを無効化する
              - isLoading が true の時、disabled を有効にする(二重送信防止)
              # type="submit"
              - フォーム送信
            */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? "ログイン中..." : "ログインする"}
            </Button>
          </form>
        </Card>

        {/*
          # 新規登録ページ(/signup)への遷移リンク
          - 未登録の人がログインページから新規登録ページへ移動できるように
          - 「新規登録はこちら」は文章の一部なので、通常の Link を使用する
        */}
        <p className="mt-6 text-center text-sm text-muted">
          アカウントをお持ちでない方は{" "}
          <Link
            href="/signup"
            className="whitespace-nowrap rounded-sm font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            新規登録はこちら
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
