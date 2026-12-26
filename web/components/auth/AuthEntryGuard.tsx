// web/components/auth/AuthEntryGuard.tsx


// 【全体の概要】
// # ログイン・新規登録フォームの入口を制御するコンポーネント
// - ログイン・新規登録フォームを表示する前に認証状態を確認し、状態に応じた案内 or 画面遷移 を行う。



// # 各フォームを表示して良い状態かどうか を 認証状態を確認し、状態に応じた案内 or 画面遷移 を行う 係
// - 認証状態に応じたフォーム or 案内 ・ 処理中表示 を返す
// - 認証状態 が 未ログイン時の場合だけフォームを返し表示する。(画面遷移)
// - 状態確認中・取得エラー・ゲスト・通常ユーザー には、案内を 表示する。




// 【ポイント】
// # フォーム(新規登録フォーム・ログインフォーム)・ゲスト終了案内パネル への遷移・表示前に限定した状態判断をする。

// # 認証状態 が ゲストには終了確認を表示する。

// # 各終了処理中・各終了失敗後 は フォームを表示しない。

// # 認証取得エラー を 未ログインとして扱わない。

// # 未ログイン確認後だけフォームをマウントする

// # ゲストの終了中の一時的な未ログイン通知によってフォームが先に表示されないよう制御する。
// - ゲスト終了処理中 に `authStatus` が `signedOut` へ変わっても、すぐにはフォームを表示しない。
// - ゲスト終了処理後の確認まで成功するとページ全体を読み直し、その新しい画面で未ログインを確認してフォームを表示する。
// - 失敗時も `hasExitFailed` を 保持するため、認証状態の通知だけでフォームが開くことを防ぐため

// # 以下の状態管理は、ゲスト終了中にsignedOut通知を受けても、終了確認が完了するまでフォームを表示しないために必要。
// `const [isExitingGuest, setIsExitingGuest] = useState(false);`
// `const [hasExitFailed, setHasExitFailed] = useState(false);`





"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSupabaseSession } from "@/app/_hooks/useSupabaseSession";
import GuestExitPanel from "./GuestExitPanel";
import Button from "../ui/Button";
import ErrorMessage from "../ui/ErrorMessage";
import LinkButton from "../ui/LinkButton";
import SiteHeader from "../ui/layout/SiteHeader";
import SiteFooter from "../ui/layout/SiteFooter";

// ### このコンポーネントが受け取る値(props)の型 を定義

// # 遷移先はログインページ(`/login`) or 新規登録ページ(`/signup`) に限定
// - 呼び出し元から、表示を制御する対象のフォームを`children` として受け取る。
// - destination の値は処理終了後の 遷移先 と 案内文 の 選択に使用する。
type AuthEntryGuardProps = {
  destination: "/login" | "/signup";
  children: ReactNode;
};


// ### 状態管理

// # 新規登録・ログイン フォーム入口で認証状態を確認する。
// - ゲスト終了中・終了失敗時は、signedOut通知が来てもフォームを開かない。
export default function AuthEntryGuard({
  destination,
  children,
}: AuthEntryGuardProps) {
  // # 認証状態(authStatus) と 認証取得エラー(errorMessage) を取得
  const { authStatus, errorMessage } = useSupabaseSession();

  // # 現在、ゲスト終了処理中かどうかを 管理。
  const [isExitingGuest, setIsExitingGuest] = useState(false);

  // # 現在、ゲスト終了処理に失敗したか(失敗後か)どうかを 管理。
  const [hasExitFailed, setHasExitFailed] = useState(false);

  // # 画面に表示するフォームの名前を destination を元に判断し決定する
  const actionName = destination === "/signup" ? "新規登録" : "ログイン";


  // ### GuestExitPanel から呼ばれる通知関数を定義

  // # 通知された処理中状態の値を保存する
  // # GuestExitPanel は、失敗した場合だけ false を通知する。成功時の通知は無し。
  // - true 通知の場合 → ゲスト終了処理を処理中にし、前回の失敗状態を解除する。
  // - false 通知の場合 → ゲスト終了処理が処理失敗時だけ届くため、処理中状態を解除して失敗状態にする。
  const handleBusyChange = (busy:boolean) => {
    // # true 通知の場合、ゲスト終了処理を処理中状態にする
    // # false 通知の場合、ゲスト終了処理の処理中状態を解除する。
    setIsExitingGuest(busy);

    // # false 通知の場合、ゲスト終了処理を失敗状態にする。
    // # 再試行開始の true では、以前の失敗状態を解除する。
    setHasExitFailed(!busy);
  };


  // # 画面遷移用の router を取得
  const router = useRouter();


  // ### フォーム表示が必要 or フォーム表示は必要無し かどうかを4条件チェック (ログインページ(/login)限定)
  // # 以下の4条件に当てはまる場合(フォーム表示は必要無し)のみ、ログイン済みユーザーをマイページへ自動遷移させる。
  // - 表示画面がログイン画面であるか
  // - 通常ユーザーであるか
  // - ゲスト終了処理中ではないか
  // - ゲスト終了処理失敗後ではないためゲスト終了処理失敗の案内を表示する必要がないか

  // # ログインページを開いた通常ユーザーは、履歴を追加しない replace でマイページ(`/mypage`) へ自動遷移する。

  // # 現在は、ログインページ(/login)でのみ、この条件(`shouldGotoMypage`)を使用し、自動遷移の処理を実行可能状態

  // # 新規登録ページ(/signup)ではこの条件(`shouldGotoMypage`)を使った自動遷移の処理は適用していない。
  const shouldGotoMypage = destination === "/login" && authStatus === "member" && !isExitingGuest && !hasExitFailed;


  // ### フォーム表示が必要無しの条件(shouldGotoMypage)を満たした場合、フォームは表示しない。`/mypage` に遷移する。(ログインページ(/login)限定)
  // # `shouldGotoMypage` の条件に当てはまるかどうか確認し、認証状態に応じた画面遷移を行う Effectとして登録
  useEffect(() => {
    if (shouldGotoMypage) {
      router.replace("/mypage");
    }
  }, [router, shouldGotoMypage]);

  // ### フォーム表示が必要 or フォーム表示は必要無し かどうかを3条件チェック(新規登録ページ(/signup)・ログインページ(/login) 共通)
  // # 以下の3条件に当てはまる場合のみ、受け取った子コンポーネントの表示内容(`children`) を渡し、それぞれの子コンポーネントで `children` を描画し、フォームをマウントする。
  // - 未ログインであるか(`authStatus === "signedOut"`)
  // - ゲスト終了処理中ではないか(!isExitingGuest)
  // - ゲスト終了処理失敗後ではない(!hasExitFailed)ためゲスト終了処理失敗の案内を表示する必要がないか

  // # フォーム表示の条件は 未ログイン(`authStatus === "signedOut"` だけにしない。
  // - ゲスト終了処理中に未ログイン通知を受けても、ゲスト終了処理中(`isExitingGuest` が `true`) or ゲスト終了処理失敗後(`hasExitFailed` が `true`) の場合、フォームを表示しない。

  // # ゲスト終了成功の確認 と その後のページの読み直しは GuestExitPanel が担当する。
  if (authStatus === "signedOut" && !isExitingGuest && !hasExitFailed) {
    return <>{children}</>;
  }


  // ### フォームを表示できない、しない場合の画面表示
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="diagnosis" />

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* ### ログインへ進む or 新規登録へ進む 見出し表示 */}
        <h1 className="text-2xl font-bold text-foreground">
          {actionName}へ進む
        </h1>

        <div className="mt-6 space-y-5">
          {/*
            ### 以下のどの条件にも当てはまらない状態(`null`)、この案内部分は表示しない。
            - isExitingGuest ? (...) : ゲスト終了処理中 の状態
            - hasExitFailed ? (...) : ゲスト終了処理失敗後 の状態
            - authStatus === "loading" ? (...) : 認証状態確認中 の状態
            - authStatus === "error" ? (...) : 認証状態取得失敗 の状態
            - authStatus === "member" ? (...) : 認証状態が通常ユーザー の状態
            - authStatus === "guest" ? (...)
          */}
          {/*
            ### ゲスト終了処理中かどうかチェック表示
            - ゲスト終了処理中の案内を最優先
          */}
          {isExitingGuest ? (
            <p className="text-sm text-muted">
              終了を確認できるまでお待ち下さい。
            </p>

          // ### ゲスト終了処理失敗後かどうかをチェック表示
          // - ゲスト終了処理失敗後はフォームを開かず再読み込みを案内
          ) : hasExitFailed ? (
            <div className="space-y-3">
              <p className="text-sm leading-6 text-muted">
                ゲスト利用の終了を確認できなかったため、{actionName}フォームは表示していません。<br/>
                通信状態を確認してから再読み込みしてください。
              </p>
              {/* ### 再読み込みボタン */}
              <Button
                type="button"
                variant="secondary"
                onClick={() => window.location.reload()}
              >
                再読み込みして確認する
              </Button>
            </div>

          // ### 認証状態確認中の表示
          ) : authStatus === "loading" ? (
            <p role="status" className="text-sm text-muted">
              認証状態を確認しています...
            </p>

          // ### 認証状態取得が失敗の場合のエラー表示
          // - エラー文が`null`または`undefined`なら代わりの文を使います。
          ) : authStatus === "error" ? (
            <div className="space-y-3">
              <ErrorMessage>
                {errorMessage ?? "認証状態を確認できませんでした。"}
              </ErrorMessage>
              {/* ### 再読み込みボタン */}
              <Button
                type="button"
                variant="secondary"
                onClick={() => window.location.reload()}
              >
                再読み込みして確認する
              </Button>
            </div>

          // ### 認証状態が通常ユーザー(`member`) の場合の表示
          ) : authStatus === "member" ? (
            // # `/login` からマイページ(/mypage)へ遷移中 表示
            shouldGotoMypage ? (
              <p role="status" className="text-sm text-muted">
                マイページへ移動しています...
              </p>
            ) : (
              // # 通常ユーザー向けへのログイン済みの案内 と マイページへのリンク 表示
              <div className="space-y-3">
              <p className="text-sm leading-6 text-muted">
                通常アカウントでログイン中です。<br/>
                別のアカウントを利用する場合は、マイページからログアウトしてください。
              </p>
              {/* マイページへの遷移リンク */}
              <LinkButton href="/mypage">
                マイページへ戻る
              </LinkButton>
            </div>
            )

          // ### 認証状態がゲスト(`guest`) の場合の表示
          // - 登録・ログインに 進む前に終了が必要の案内を表示
          ) : authStatus === "guest" ? (
            // # 新規登録・ログイン を行うためにゲスト終了処理が必要であることの案内 と マイページへのリンク(認証状態はゲスト状態のまま) 表示
            <div className="space-y-3">
              <p className="text-sm leading-6 text-muted">
                現在、ゲストとして利用中です。<br/>
                {actionName}へ進むには、ゲスト利用を終了してください。<br/>
                今回の診断結果はアカウントには引き継がれません。
              </p>
              {/* マイページへの遷移リンク */}
              <LinkButton href="/mypage" variant="text">
                ゲスト利用を続ける
              </LinkButton>
            </div>
          ) : null}


          {/*
            ### ゲスト終了パネルを表示
            # ゲスト終了処理後に遷移するページ(destination) と ゲスト終了処理中・失敗通知を受け取る関数(`handleBusyChange`) と 子コンポーネントのパネルの再読み込みボタン を表示するかどうかの値(`showReloadButton`) を渡す。

            # ゲスト終了処理の途中で未ログイン通知を受けても、処理中フラグがフォーム表示を止め、終了パネルが取り外されない構成
            - ゲスト終了処理中もゲスト終了パネルをマウントしたままにし、終了確認 と ページの再読み込み を完了できるようにする。

            # ゲスト終了失敗後にゲスト以外へ変わった場合でも、再読み込みボタン・操作の担当は、以下のような構成
            - 親コンポーネント：失敗案内と再読み込みボタンを表示
            - 子コンポーネント：詳細なエラーを表示し、再読み込みボタンは表示しない
          */}
          <GuestExitPanel
            destination={destination}
            onBusyChange={handleBusyChange}
            showReloadButton={false}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

