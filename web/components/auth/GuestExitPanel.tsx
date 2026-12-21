// web/components/auth/GuestExitPanel.tsx

// 【全体の概要】
// # ゲスト利用終了の確認・実行・終了後の遷移を行う共通コンポーネント






// 【役割】
// # 入力・利用元
// - `onBusyChange` は必須。
// - `destination` は `/` が既定遷移先。`/login`・`/signup` も遷移可能とする。
// - `showReloadButton` はtrueが既定値。
// - 開始画面、マイページ、認証ガードで利用する。

// # 処理の順序
// ゲストか確認
// ↓
// 利用終了と引継ぎ不可の確認ダイアログ
// ↓
// 処理中通知
// ↓
// `getSession()` で現在も同じ匿名ユーザーか確認
// ↓
// `signOut({ scope: "local" })`
// ↓
// 再度 `getSession()` でセッション消失を確認
// ↓
// 遷移する。

// # 遷移方法
// - トップへは `router.replace`・ログイン・登録へは `window.location.replace` を使う。
// - ゲスト終了処理キャンセル時は終了処理を開始しない。
// - ゲスト終了処理成功時は親へfalseを通知せず、遷移完了まで処理中表示を維持する。

// # 失敗時
// - 認証状態変更・認証状態確認エラー・ゲスト終了処理エラー・ゲスト終了処理終了後のsession残存 を共通エラーで案内し、親へfalseを通知する。
// - ゲスト状態が残れば再実行ボタン・ゲスト以外へ変化していれば設定に応じて再読み込みボタン を表示する。

// # 処理範囲
// - Supabase の session終了を扱う。
// - DBに保存した診断レコードの削除や、通常アカウントへの所有者変更を行うコードはこの処理に含まれていない。
// - ref で 重複処理 と アンマウント後の反映 を抑止する。




// # マイページ・新規登録ページ・ログインページ・診断開始画面 で使用し、ゲスト利用を終了することを可能にする

// # ゲスト終了の注意文 と ゲスト利用終了ボタン を表示する

// # 利用者 に ゲスト利用終了の意思 を確認するパネル

// # 操作対象 が 同じゲストであること を再確認する

// # 現在のsession を終了する(サインアウト処理)

// # ゲスト終了を確認できたら指定されたページへ遷移する(ゲスト終了後の遷移)

// # 確認できなければエラーを表示する




// 【ポイント】
// # ゲスト終了(サインアウト)直前のユーザー確認

// # 連打防止

// # 画面離脱後の処理停止

// # ゲスト終了成功時 と ゲスト終了失敗時 の 表示の分離

// # 診断開始ボタン を 隠す処理はしない
// - 診断開始ボタン を 隠すのは親コンポーネントの担当



// 【親コンポーネントでの呼び出し・連携条件・注意】
// # このコンポーネントを、guest状態の条件分岐だけで取り外さない。

// # `onBusyChange(true)` を受け取った親が、周囲の操作を抑止する。

// # ゲスト終了成功時 は 画面遷移まで処理中状態を維持し、ゲスト終了失敗時だけ解除する。


// 【親コンポーネントとの制約】
// # マウント状態の確認は、送信済みのサインアウト要求を取り消さない。

// # 操作直前にユーザー状態 を 確認するが、別タブとの完全な排他制御ではない。

// # アプリDBのデータ削除・発行済みトークン の即時失効を保証しない。




// 【このコンポーネントの担当範囲外】
// # アプリDB上のユーザー・診断データの削除

// # `currentGuestDiagnosisId` の削除・更新

// # `localStorage.clear()` による、現在のオリジン(`http://localhost:3000` etc) の `localStorage`の保存データ を一括削除する。
// - 認証情報以外の保存済みデータ を 消す可能性があるため、この操作は行わない。

// # ゲスト終了(サインアウト)後に、通常ユーザーへの自動切り替え、ログイン

// # ゲスト終了時に自動的な新ゲスト再作成





// 【ゲスト終了時の流れ】

// ゲスト終了ボタンを押す
// ↓
// ゲスト終了(サインアウト)すると今回の結果に戻れない旨を確認する
// ↓
// ゲスト終了(サインアウト)処理中状態にし、親コンポーネントへ通知して診断開始などの操作を隠す。
// ↓
// ゲスト終了(サインアウト)操作処理中 の 現在のsession が操作開始時点と同じゲストか確認する
// ↓
// scope: "local" でゲスト終了(サインアウト)する
// ↓
// このクライアントにsession が残っていないか確認する
// - 成功時 : ゲスト終了(サインアウト)に成功したらゲスト終了(サインアウト)処理中表示を画面遷移まで維持したまま指定した画面へ遷移する
// - 失敗時 : エラーを表示し、ゲスト終了(サインアウト)処理中状態を解除する。成功扱いにしない


"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSupabaseSession } from "@/app/_hooks/useSupabaseSession";
import { supabase } from "@/lib/supabase/client";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";

// ### 受け取る値 と 状態管理

// # このコンポーネントが受け取る値(props)の型 を定義

// # onBusyChange
// - 親コンポーネントへ処理中/失敗後 の解除を通知する関数
// - onBusyChange 自体には、画面を隠す機能はない。
// 親コンポーネントから渡された関数を呼び出している
// - busy : 引数の名前
// - boolean : true または false
// - => void : 呼び出し側が戻り値を利用しない関数
// # 以下の通知に使用する
// - onBusyChange(true); // ゲスト終了(サインアウト)処理が始まった
// - onBusyChange(false); // 失敗して処理中状態を解除した

// # destination?
// - 省略可能な移動・遷移先 を定義
// - TypeScript上で3つのパスに限定している。

// # showReloadButton?
// - `GuestExitPanel.tsx` で再読み込みボタンを表示するかどうかの値の型を定義
// - 親コンポーネントが再読み込みボタン・操作を表示する場合は false を指定することで、`GuestExitPanel.tsx`では再読み込みボタン・操作を表示しない。
// - ゲスト終了処理 や エラー表示の有無には影響しない。

type GuestExitPanelProps = {
  onBusyChange: (busy: boolean) => void;
  destination?: "/" | "/login" | "/signup";
  showReloadButton?: boolean;
};


// ### コンポーネント と 状態管理を定義

// # このコンポーネントで、似ているようで異なる以下の3つの値を使用している
// 値 : 担当
// - isExiting : このパネルを「ゲストを終了しています」の表示へ切り替える
// - inFlightRef.current : 再描画を待たずに連打を止める
// - 親コンポーネントの isExitingGuest : 診断開始など、パネル外の操作を隠す


// # 親コンポーネントから props を定義した型(GuestExitPanelProps)で受け取り onBusyChange destination を取り出している。
// - 移動先が省略された場合は`"/"`を使うことにすることを指定。
export default function GuestExitPanel({
  onBusyChange,
  destination = "/",
  showReloadButton = true,
}: GuestExitPanelProps) {
  // # 画面遷移のための useRouter を取得。
  const router = useRouter();

  // # 遷移先に応じてゲスト終了ボタン文言を選択する。
  const actionLabel = destination === "/signup" ? "ゲスト利用を終了して新規登録へ進む" : destination === "/login" ? "ゲスト利用を終了してログインへ進む" : "ゲスト利用を終了する";

  // # 現在の認証状態(authStatus) と session を 共通hook から取得する
  const { authStatus, session } = useSupabaseSession();

  // # ゲスト終了(サインアウト)処理中かどうかを画面表示用パネルの state として管理する。初期値はfalse
  // - 値の状態によって利用者に見せる表示画面を変える役割
  const [isExiting, setIsExiting] = useState(false);
  // # ゲスト終了(サインアウト)処理のエラーメッセージを管理している。初期値は空文字
  const [errorMessage, setErrorMessage] = useState("");

  // # 同じゲスト終了(サインアウト)処理の連打・重複実行を防ぐref として管理する。
  // - 再描画を待たずに、次の実行を止める役割
  // - ゲスト終了処理を一度開始後、再度開始しないために必要
  const inFlightRef = useRef(false);
  // # このコンポーネントが現在マウントされているかを保持するref として管理する。
  // - 送信済みの通信を取り消す仕組みではない。
  // - 通信が戻った後に、表示更新や遷移を続けてよいか判断するために必要
  const isMountedRef = useRef(false);


  // ### マウント状態の管理

  // # マウント・アンマウント に対応する処理を登録

  // # useLayoutEffect
  // - この useLayoutEffect は、ブラウザを再描画前に実行される マウント管理用Effect。ref だけを更新している。
  // - この ref は通信のキャンセル機能ではない。アンマウント後の状態更新や画面遷移を避けるために使う。
  useLayoutEffect(() => {
    // # マウント時(このコンポーネント追加時)
    // - このコンポーネントが存在している印(true)をつける
    // - 重複実行防止・再試行を許可しない。
    isMountedRef.current = true;

    // # アンマウント実行時
    // - アンマウント(このコンポーネント(ゲスト終了パネル)が取り外される)時などの、クリーンアップ(存在している印(true)を外す)を行い、
    // 後続の非同期処理は、この値を確認して状態更新や画面遷移を止める印(false)をつけて、ゲスト終了処理を中止する。
    // - 重複実行防止の解除・再試行を許可する
    return () => {
      isMountedRef.current = false;
    };
  }, []);


// ### ゲスト終了開始の確認

  // # ゲスト終了ボタンを押した直後にこのコンポーネントを引き続き実行してよいか確認する
  // - アンマウント済み or 処理中 or ゲスト以外 or session がない のいずれかの条件に当てはまった場合、
  // ゲスト終了(サインアウト)処理中止
  const handleExit = async () => {
    if (
      !isMountedRef.current || inFlightRef.current || authStatus !== "guest" || !session
    ) {
      return;
    }


    // # 対象ユーザー と ゲスト終了(サインアウト)意思 の確認
    // - クリック時点のユーザーIDを保存。
    // - 通信待ちの間に別ユーザーへ切り替わっていないか比較し、同じゲストのユーザーIDかどうかを確認するために使用する。
    const expectedUserId = session.user.id;

    // # ブラウザ標準の確認ダイアログを呼び出し、表示
    const confirmed = window.confirm(
      "ゲスト利用を終了すると、今回の診断結果には戻れなくなります。" + "結果は新規登録後やログイン先のアカウントには引き継がれません。" + `${actionLabel}ことでよろしいですか？`,
    );

    // # 利用者がゲスト終了(サインアウト)に同意したかどうか確認
    // - ゲスト終了に同意しなかった場合、ゲスト終了せず、確認ダイアログを終了し、ゲスト利用継続する
    if (!confirmed) {
      return;
    }

    // # ゲスト終了(サインアウト)処理中へ切り替える
    // - この時点ではゲスト終了(サインアウト)は実行していない。
    // 先に追加操作を抑え、その後で sessionを再確認するため

    // # ref に処理中の印(true)を付け、連続実行を止める。
    inFlightRef.current = true;
    // # このパネルを処理中表示へ切り替えて表示
    setIsExiting(true);
    // # 前回のエラーメッセージを削除
    setErrorMessage("");
    // # 親コンポーネントへ処理開始であることを通知する。
    // - 親コンポーネントが診断開始部分(フォーム・周辺操作 etc)を隠す
    onBusyChange(true);


    // ### 同じゲストかどうか確認する

    try {
      // ### 現在のゲストの認証状態(session)を再確認する。

      // # 認証状態を比較し、同じゲストであることを再確認する
      // - 表示時点ではなく、操作時点の認証状態を確認する。

      // # 戻り値から必要な値を取り出し、受け取る
      const {
        data: { session: currentSession },
        error: sessionError,
      } = await supabase.auth.getSession();

      // # 待っている間にアンマウントされていないか確認し、アンマウント済みの場合、以降の処理中止。
      if (!isMountedRef.current) {
        return;
      }

      // # session 取得が失敗の場合のエラー処理
      if (sessionError) {
        throw new Error("session-check-failed");
      }

      // # ゲスト終了対象が適切か確認する
      // - 別ユーザーへ切り替わっているのに、そのユーザーを終了させることを避けるための再確認。
      // - sessionなし or ゲストユーザーではない or クリック時とユーザーIDが違う のいずれかに当てはまった場合、
      // ゲスト終了(サインアウト)処理を実行しない。処理中止。
      // # currentSession?.user.is_anonymous !== true
      // - 不明な値もゲストとして扱わないようにしている。
      if (
        !currentSession || currentSession.user.is_anonymous !== true || currentSession.user.id !== expectedUserId
      ) {
        throw new Error("session-changed");
      }


      // ### ゲスト終了(サインアウト)実行 と ゲスト終了確認

      // # 現在のsession を対象にゲスト終了実行。
      // - 現在のsession を終了し、戻り値がエラーの場合、signOutError として受け取り、失敗処理へ進む。
      // # scope: "local"
      // - 現在のsession を対象とする指定。
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local",});

      // # 通信待ちの間にアンマウントされていないか確認し、アンマウント済みの場合、処理中止。
      if (!isMountedRef.current) {
        return;
      }

      // # ゲスト終了処理が失敗の場合のエラー処理
      if (signOutError) {
        throw new Error("sign-out-failed");
      }

      // # sessionが残っていないことを確認
      // - signOut() によりゲスト終了(サインアウト)を行い、エラーを返さないことを確認し、
      // このクライアントでsessionが残っていないことを確認できた状態になってから遷移するため

      // # 現在、すでに取得済みの session (戻り値)を再度取得し、残っていないことを確認。
      // - ゲスト終了処理(サインアウト)終了後、の 現在のsession を再度取得。
      // - ゲスト終了処理を終了したことを確認するために必要。
      const {
        data: { session: remainingSession },
        error: verificationError,
      } = await supabase.auth.getSession();

      // # 通信待ちの間にアンマウントされていないか確認し、アンマウント済みの場合、後続処理中止。
      if (!isMountedRef.current) {
        return;
      }

      // # ゲスト終了処理の終了を確認できない場合のエラー処理
      // - session確認エラー or session が残っている 場合、終了を確認できないため、例外を投げ、失敗時の処理を行う
      if (verificationError || remainingSession) {
        throw new Error("sign-out-not-confirmed");
      }

      // # 遷移先がトップページ("/")かどうか判定し、トップページならNext.js の画面遷移を使用して遷移実行
      // # try内のここまでの処理が成功時は処理中表示を解除せず、終了確認できた場合だけ、指定された画面(トップページ(`/`) or ログインページ(`/login`) or 新規登録ページ(`/signup`))へ遷移する。
      // - replace を使い、ブラウザーの現在の履歴項目をトップページ("/")に置き換える
      // - 「処理中表示の維持」は、成功時に setIsExiting(false) などを呼ばないことで実現している。
      if (destination === "/") {
        router.replace("/");

      // # ここまでと同じURLの 新規登録ページ・ログインページ にいる場合もページ全体を読み直し、終了処理中の状態を破棄して認証状態を確認し、指定された画面(destination)へ遷移する。
      // - 今回は登録・ログイン画面自身から終了するため、同じURLへ遷移する場合があるため、
      // この2画面ではページ全体を読み直す方法とし、ログインページ(`/login`) or 新規登録ページ(`/signup`)へ遷移可能にしている。
      } else {
        window.location.replace(destination);
      }



      // # ゲスト終了処理を失敗(try内で発生)し、確認できなかった例外の場合のエラー処理を catch {...} で扱う
      // # try内の以下の例外を対象
      // - throw new Error(...) で自分から発生させた例外
      // - SDK などの処理中に発生した例外
    } catch {
      // # 失敗時にも、通信待ちの間にアンマウントされていないか確認し、アンマウント済みの場合、表示更新せず、以降の処理中止。
      if (!isMountedRef.current) {
        return;
      }

      // # 利用者向けのエラーメッセージを設定する
      setErrorMessage(
        "ゲスト利用の終了を確認できませんでした。" + "ユーザー状態が変わった可能性もあります。" + "再読み込みして状態を確認してください。",
      );

      // # ゲスト終了処理成功時は、親コンポーネントに`false` を通知しない。
      // # 処理中状態の解除は、失敗時だけ行う。
      // - 成功時は指定した画面へ遷移するまで処理中表示を維持するため、成功時は、finally で一律に解除しない。
      // 遷移前にフォームが見えてしまうのを防ぐため
      // - 失敗時だけ、catch内で連打防止・処理中表示・親コンポーネントへの通知を解除する。解除は失敗時だけに限定する。
      // 成功時にも解除すると、遷移前に未ログイン向けのボタンなどが再表示される可能性があるため。


      // # 連打防止用の処理中フラグを解除する
      inFlightRef.current = false;
      // # このパネルの処理中表示を解除する
      setIsExiting(false);
      // # 親コンポーネントにも処理失敗による処理中状態の解除を通知する
      // - ゲスト終了処理成功時には`onBusyChange(false);` を呼ばない。
      onBusyChange(false);
    }
  };


  // ### 画面表示部分


  // ### ゲスト終了処理中のメッセージ表示

  // # ゲスト終了処理中かどうかを確認
  // # ゲスト終了(サインアウト)の処理中は、共通hook の  認証状態(authStatus)が未ログイン(signedOut) に変わっても、
  // 指定された画面への遷移まで処理中メッセージの表示を優先して表示を維持する。
  // - `signOut()` : Supabaseのサインアウトを実行するメソッド
  // - `signedOut` : アプリの共通フックが返す未ログイン状態

  // # if(isExiting) {...} の分岐を authStatus !== "guest" より前に置くことが重要
  // - ゲスト終了(サインアウト)の通知で認証状態が先に未ログインへ変わっても、
  // isExiting が true なら処理中表示を維持できる。
  if (isExiting) {
    return (
      <p role="status" className="text-sm text-muted">
        ゲスト利用を終了しています...
      </p>
    );
  }

  // # ユーザーがゲストでは無い(ゲスト以外)状態で、ゲスト終了エラーもない場合の処理、表示
  // - 現在の状態がゲスト以外か確認する
  // - 終了操作のエラーがないか確認する
  // - ユーザーがゲスト以外でエラーもなければ、このゲスト終了パネル(コンポーネント)は何も描画(表示)しない
  // - 失敗後に認証状態が変わっていた場合も、エラーを隠して成功扱いにしない。
  if (authStatus !== "guest") {
    if (!errorMessage) {
      return null;
    }

    // # ユーザーがゲストでは無い(ゲスト以外)状態で、ゲスト終了エラーがある場合の処理、表示
    // - エラーメッセージ を表示
    // - ゲスト終了(サインアウト)の確認中に認証状態が変わり、ゲスト終了を確認できなかった場合に使用する表示
    return (
      <div className="space-y-3">
        {/* 共通のエラー文表示 */}
        <ErrorMessage>
          {errorMessage}
        </ErrorMessage>

        {/*
          # 再読み込みボタンを配置(フォーム送信にならない通常ボタン)
          - showReloadButton が true の場合だけ、再読み込みボタンも表示する。
          - クリック時にページを再読み込みして、現在の認証状態を確認し直す

          # 親コンポーネントが再読み込み操作を担当する場合は、ボタンだけ非表示にする。
          - エラーメッセージとパネル自体は表示を維持する。
        */}
        {showReloadButton && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => window.location.reload()}
          >
            再読み込みして確認する
          </Button>
        )}
      </div>
    );
  }

  // ### ゲスト向け終了操作パネルを表示する
  // - ここまでの条件に当てはまらなければ、現在はゲストで、終了処理中ではない

  // # ゲスト終了パネル と 注意文
  return (
    <section
      aria-label="ゲスト利用の終了"
      className="space-y-3 border-t border-border pt-4"
    >
      <p className="text-sm leading-6 text-muted">
        ゲスト利用を終了すると、今回の診断結果には戻れなくなります。<br/>
        結果は新規登録後やログイン先のアカウントには引き継がれません。
      </p>

      {/* # ゲスト状態が残っている場合のエラーメッセージ表示 */}
      {errorMessage && (
        <ErrorMessage>{errorMessage}</ErrorMessage>
      )}

      {/*
        # ゲスト終了ボタン
        - クリック時に "handleExit" を呼び出す
        - フォーム送信を行わない通常ボタンとする。
      */}
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={handleExit}
      >
        {actionLabel}
      </Button>
    </section>
  );
}
