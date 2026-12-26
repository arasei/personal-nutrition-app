// web/app/login/page.tsx

// 【全体の概要】
// # ログインページ
// - 利用者が入力した メールアドレス・パスワード を 使用してログイン処理を実行する ログインページ

// # AuthEntryGuard(入口制御) で 認証状態を確認し、未ログインの場合だけ LoginForm を表示する。

// # LoginForm は 入力された メールアドレス と パスワード を受け取り、Supabase Auth へログインを要求し、ログイン可能状態を作る。
// - LoginForm の 入力・送信・失敗表示 を行う

// # ログイン成功後 の マイページ(`/mypage`)への遷移 は AuthEntryGuard が担当する。
// - ログイン成功後は 認証イベント を AuthEntryGuard が 検知し、LoginForm を取り外してマイページへ遷移する。






// 【ポイント】
// # `login/page.tsx` は 入口

// # ログイン画面は `Client Component`

// # 認証の本体は `supabase.auth.signInWithPassword(...)` で行う

// # ログイン画面の後に、API側で「ログイン済み本人か」を確認する(認証・認可の土台)

// # `client.ts` の `supabase` は、 ブラウザ側から `Supabase Auth` にアクセスするための共通窓口。

// # ログイン画面では、 メール入力・パスワード入力し、 supabase.auth.signInWithPassword(...) で認証を行う流れ。
// その後、ログイン状態を今後使うことで、以下を可能にする。
// - 診断開始API で `userId` を `body` から受け取らない。
// - session から `user` を取得する 他人の `diagnosisId` を使えないようにする

// # `try` / `catch` / `finally` によりログイン通信中、認証失敗とは別のエラーが起きた場合の処理を追加

// # `required` による必須入力チェックを追加(空欄送信を防ぐため)

// # ログイン後の認証状態は useSupabaseSession を通じて確認・管理する。

// # 認証状態に応じたマイページへの画面遷移は `AuthEntryGuard` が担当する。

// # ログイン処理 と ログイン後の画面遷移 を担当するものは異なる。

// # login/page.tsx : ログイン処理を要求する。

// # Supabase Auth : ログイン処理を実行する。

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



// # `login/page.tsx`
// - ログイン処理・入力値・エラー表示 を担当する

// # `Button.tsx`
// - ボタンの共通デザイン を担当する



"use client";

import { useEffect, useRef, useState } from "react";
// # client側用 の Supabaseインスタンスを読み込む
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
// # ログイン用 の 認証状態に応じた入口制御
import AuthEntryGuard from "@/components/auth/AuthEntryGuard";


// ### ログイン用 の 入口制御 と ログインフォームの分離


// ### ログイン用の入口制御(AuthEntryGuard)を配置
// - ゲスト終了を確認するまでは、ログインフォームをマウントしないため

// # AuthEntryGuard.tsx にて 未ログイン確認後だけ LoginForm(ログイン画面) を表示する。

// # `LoginPage` と `LoginForm` を分けたことで、認証状態が ゲストなどの状態へ変わった場合に、フォームを取り外し、フォーム入力用state も破棄できるように分離する構成
export default function LoginPage() {
  return (
    <AuthEntryGuard destination="/login">
      <LoginForm />
    </AuthEntryGuard>
  );
}


// ### 入力・送信を担当するフォームを定義

// ### フォーム入力値・処理状態 を管理・監視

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

  // # フォームが現在マウントされているかの印を監視
  // - isMountedRef は、送信済みリクエストをキャンセルしない。
  // - マウントされていない場合の状態更新を止めるためのもの
  const isMountedRef = useRef(false);
  // # フォーム送信処理実行中かどうかの印を監視
  // - 送信処理の重複を止めるため
  const inFlightRef = useRef(false);


  // ### フォームのマウント状態を管理する useEffect
  useEffect(() => {
    // # フォームがマウント時の処理
    // - 現在、マウントしている状態の印(true)にする
    isMountedRef.current = true;

    // # フォームがアンマウント時(取り外し時)の処理
    // - 取り外された場合、マウントしていない状態の印(false)にする
    return () => {
      isMountedRef.current = false;
    };
  }, []);


  // ### フォーム送信開始処理 と 直前再確認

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

      // # 入口制御(AuthEntryGuard.tsx)実行し、フォーム表示後に別タブなどで認証状態が変わっていないか、ログイン要求を送る直前に再確認する。
      // - 別タブなどでゲスト状態へ変わった場合にも可能な範囲でフォーム送信を止める確認処理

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

      // # ログイン処理失敗通知データ
      // - 返ってきたオブジェクトからerrorプロパティだけ取り出しerrorという変数に入れ、扱う。
      const error = result.error;
      
      // # ログイン処理失敗の場合の エラー処理
      if (error) {

        console.error("ログインに失敗しました:", error)

        // ### ログイン処理失敗の場合の エラーメッセージ・案内 表示(新規登録時、メール確認未完了の場合)
        // - 以前、新規登録フォームにて登録情報を入力し送信済みだが、登録確認メールにて確認処理を行なっていない場合のエラー表示

        // # 確認メールにて確認処理を実行することを案内

        // # error.code
        // - `code` はプログラムが、何のエラーなのかを判断するための値
        if (error.code === "email_not_confirmed") {
          setErrorMessage(
            "メールアドレスの確認が完了していません。確認メールをご確認ください。",
          );
          return;
        }
        // ### ログイン処理失敗の場合の エラーメッセージ・案内 表示(新規登録時、メール確認完了済みの場合)
        // - 以前に新規登録情報送信・登録確認メールにて確認処理 完了後、登録した内容と入力したメールアドレス or パスワードが不一致 etc の場合のエラー表示
        setErrorMessage(
          "メールアドレスまたはパスワードが正しくありません。",
        );
        return;
      }

      // ### ログイン処理成功時 の マイページへの遷移処理 は 入口制御側(AuthEntryGuard.tsx)が担当する。
      // - ログイン処理成功時は、ログイン後の認証状態を AuthEntryGuard.tsx が受け取り、マイページへ遷移する構成。
      // - そのため、このページでマイページ遷移処理は書かない。

      // ### ログイン成功時の流れ
      // # signInWithPassword に成功
      // ↓
      // # 共通hook が `member` を受け取る。
      // ↓
      // # AuthEntryGuard が LoginForm を取り外す。
      // ↓
      // # AuthEntryGuard の Effect が /mypage へ遷移する。


    // ### ログイン処理中の例外のエラー処理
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


      // # フォームが現在マウントされているかの印を解除
      // - フォームがまだマウントされているか確認し、まだマウント状態の場合のみ送信中状態(ログイン処理中状態)を解除する
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };


  // ### ログインフォーム・ページの表示

  return (
    <div className="flex min-h-screen flex-col">
      {/* ### ログインページ専用のヘッダー */}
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
          ### 入力フォーム
          - ひとまとまりの入力エリア(メールアドレス・パスワード)

          # ログインボタンを押した時にフォームの内容を送信し、`handleLogin` を呼び出し、ログイン処理を実行。
        */}
        <Card className="mt-8">
          <form
            onSubmit={handleLogin}
            className="space-y-5"
          >
            {/* ### メールアドレス入力欄 */}
            <div className="space-y-2">
              <Label htmlFor="email">
                メールアドレス
              </Label>

              {/*
                # required : 入力必須項目・ブラウザー標準の入力検証。
                - requiredによる未入力、type="email"による形式の不備がある場合は、
                通常のフォーム送信を止め、ブラウザーが入力案内を表示する。

                # この検証自体はerrorMessageを設定しない。
                - 入力案内はブラウザーが表示し、errorMessageとは別に扱う。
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


            {/* ### パスワード入力欄 */}
            <div className="space-y-2">
              <Label htmlFor="password">
                パスワード
              </Label>

              {/*
                # required : 入力必須項目・ブラウザー標準の入力検証。
                - requiredによる未入力、type="password"による形式の不備がある場合は、
                通常のフォーム送信を止め、ブラウザーが入力案内を表示する。

                # この検証自体はerrorMessageを設定しない。
                - 入力案内はブラウザーが表示し、errorMessageとは別に扱う。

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
              ### アプリの処理で設定したエラー表示(session確認失敗・認証、登録処理の失敗・例外 etc)

              # required などのブラウザー標準の入力案内とは別に扱う。

              # error を受け取った場合だけ {errorMessage} を表示
              - errorMessage が空文字の場合、表示しない。
            */}
            {errorMessage && (
              <ErrorMessage>
                {errorMessage}
              </ErrorMessage>
            )}

            {/* ### ログインボタン */}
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
          ### 新規登録ページ(/signup)への遷移リンク
          - 未登録の人がログインページから新規登録ページへ遷移できるようにしている。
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
          ### トップページ(/)への遷移リンク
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

      {/* ### 共通のページフッター */}
      <SiteFooter />
    </div>
  );
}
