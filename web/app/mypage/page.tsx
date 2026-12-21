// web/app/mypage/page.tsx


// 【全体の概要】
// # ユーザー別の診断・履歴・終了操作。

// # 通常ユーザー と ゲスト が利用するマイページ
// - ログイン後の遷移先となるマイページ

// # 診断開始ボタンを表示し、通常ユーザーには履歴とログアウトも表示する。
// - 「診断を始める」を押すことで、POST /api/diagnosis/start を呼び、新規作成された診断IDを使って質問1ページへ遷移し、診断開始可能。
// - 「履歴を見る」 の リンク から 履歴一覧ページ(`web/app/history/page.tsx`) へ遷移可能

// # 通常ユーザーのログアウトはマイページ(/mypage)が担当する。

// # ゲスト終了操作は、GuestExitPanel が担当する。

// # データへのアクセス権限は、引き続きAPI側で判定する。



// 【役割】
// # 入口・表示
// - `/mypage` の `Client Component`。
// - `authStatus` を使い、確認中・認証エラー・未ログイン・ゲスト・通常ユーザー を分岐する。
// 未ログインは終了処理中・失敗状態などを除きログインページへ遷移する。

// # 診断と履歴
// - 認証済みなら 診断開始ボタン(`StartButton`) を表示する。
// - ゲストには 引継ぎ不可 と 再診断後の旧結果の閲覧制限 を説明する。
// - 履歴カード と 通常ログアウトボタン は 通常ユーザーに限定して表示する。

// # 終了操作
// - 通常ログアウトは `signOut({ scope: "local" })` が成功するとトップへ遷移する。
// - ゲスト終了は `GuestExitPanel` にて実行し、終了処理中は本文を取り外す。
// - ゲスト終了処理失敗後は `hasGuestExitFailed` を保持して失敗案内を表示する。

// # 失敗時・関連
// - 認証エラーは再読み込み・通常ログアウト失敗はエラーメッセージを表示する。
// - 各ref で 処理重複 と アンマウント後の反映 を抑止する。
// - 通常ログアウト と ゲスト終了 では終了後のセッション再確認の実装が異なり、再確認はゲスト終了パネル側にある。



// # authStatus(認証(ユーザー)状態)・token(アクセストークン)・認証エラー を確認する

// # authStatus(認証確認の状態 と ユーザー種別)ごとに、本文・表示 を切り替える。
// - loading : 認証状態確認中の案内
// - error : エラー と 再読み込みボタン
// - signedOut : ログイン画面への遷移案内
// - guest : ゲスト向け案内 と 診断開始ボタン
// - member : 診断開始・履歴・通常ログアウト

// # 終了処理中は、その処理による遷移を優先する

// # `GuestExitPanel` は、本文の条件分岐の外に置き、処理中も維持する。

// # 通常の未ログインの場合、 `/login` に自動遷移する。(通常ログアウト・ゲスト終了処理中・ゲスト終了失敗後は`/login` への自動遷移を止める。)

// # ログイン済みならマイページメニューを表示する

// # 診断開始ボタンを表示する

// # 通常ユーザーにだけ 履歴一覧へのリンクを表示する

// # ログアウト処理を実行し、成功後にトップページへ遷移する



// 【ポイント】
// # マイページ(/mypage) から診断開始ページ と 履歴一覧ページ へ遷移できる

// # 通常の未ログインの場合は ログインページ(/login) に遷移する。

// # 認証(ユーザー)種別識別ごとのマイページ表示
// - 履歴表示は通常ユーザー限定

// # 認証状態を取得して判定し、認証状態ごとに表示分岐
// -  Supabase の session で token(認証) の有無 と authStatus(認証確認の状態 と ユーザー種別) を確認、判定し、"guest"(ゲスト) と "member"(通常ユーザー) のそれぞれのユーザー状態に対応した表示内容を表示する。
// - token は通常ログアウトの実行前チェックに使用。
// - 認証取得エラーを未ログインと決めつけない。

// # ゲスト終了処理中・ゲスト終了処理失敗後 の表示・処理 を分岐

// # ゲスト終了処理中は本文を隠し、終了パネルだけ残す
// - 現在、GuestExitPanelは、認証状態の条件分岐の外側に置いている。
// - ゲスト終了処理の途中にreturn <PageLoading />などでページ全体を差し替える構成ではない。

// # ゲスト終了処理に失敗した場合、通常メニューを一時的に隠した状態にして、通常のメニューを失敗案内に置き換え表示する。
// - 状態が不確かなまま診断開始などを続けないように通常の操作を再開させず、終了パネルのエラー案内 を優先する。
// - ゲスト認証が残っていればパネルから終了を再試行でき、再読み込みでも現在の状態を確認できる。

// # 通常のログアウトは scope: "local" で現在のセッションを対象とする指定の 既存方式を維持し、実行する


// # 画面表示条件確認の順番 の現在の仕様
// - ゲスト終了に失敗した場合、その後の認証状態より先に失敗案内を表示する。
// - ゲスト終了中は本文全体を隠し、終了パネルを維持する。

// # 以下は、ゲスト終了処理中ではない場合の本文の表示順。

// 通常ログアウト中(isLoggingOut)
//     ↓ 該当しない
// ゲスト終了失敗後(hasGuestExitFailed)
//     ↓ 該当しない
// 認証確認中(authStatus === "loading")
//     ↓ 該当しない
// 認証エラー(authStatus === "error")・未ログイン(authStatus === "signedOut")・認証済み(authStatus === "guest"・authStatus === "member")


// # ゲスト終了パネル配置・表示について

// - `GuestExitPanel.tsx` が 認証状態 と 処理状態 に応じて表示を決めている。

// - パネルは常に配置している状態だが、常に終了ボタンが見える状態ではない。

// - 親コンポーネント(/mypage)で 現在の処理状態の通知を受け取る関数(handleGuestBusyChange) を実行せず、 `onBusyChange` として `GuestExitPanel.tsx` に渡し、
// `GuestExitPanel.tsx` が onBusyChange(true / false) を呼び、親で定義した関数(handleGuestBusyChange)が実行し、親コンポーネント(/mypage) へ処理状態を通知する。

// - 親コンポーネント(/mypage)が 受けた通知を元に、state・ref を更新し、マイページ本文の表示と(/login) への自動遷移を制御する。

// - 表示方法について、
// `GuestExitPanel.tsx` が 認証状態・処理状態に応じて 表示するべき内容・表示するべきかどうかを判定を行い、決める。
// ゲスト利用中は、マイページ(/mypage)本文 と 終了パネルを両方表示する。
// ゲスト終了処理を開始して onBusyChange(true) がマイページ(/mypage)に通知された場合、マイページ(/mypage)が一時的に本文を隠し、ゲスト終了処理中の案内の内容のゲスト終了パネルを表示する。
// ゲスト終了失敗時は本文を失敗案内へ切り替え、ゲスト終了パネルのエラー表示を維持する。

// # ゲスト終了処理 を 開始した 場合の流れ
// GuestExitPanelが処理を開始
//     ↓
// onBusyChange(true) : ゲスト終了処理を開始した通知
//     ↓
// 親のhandleGuestBusyChange(true)
//     ↓
// マイページ本文を隠す。
//     ↓
// ゲスト終了中案内パネルを表示。(ゲスト終了を確認できた場合、パネル側でトップへ遷移を実行可能。)
// - ゲスト終了処理成功時は、ゲスト終了処理中状態を解除(onBusyChange(false)) の通知しない。処理中状態を維持する。


// # ゲスト終了処理 が失敗し、ゲスト終了処理中状態を解除した 場合の流れ
// GuestExitPanelが終了失敗を検出
//     ↓
// onBusyChange(false) : ゲスト終了処理に失敗し、ゲスト終了処理中状態を解除した通知
//     ↓
// 親のhandleGuestBusyChange(false)
//     ↓
// 本文を失敗案内へ切り替え、自動遷移を止める










// 【このファイル内の流れ】
// /login
//   ↓
// ログイン成功
//   ↓
// router.replace で /mypageへ遷移
//   ↓
// /mypage
//   ↓
// useSupabaseSession から現在の authStatus(認証(ユーザー)状態 と ユーザー種別)・token(アクセストークン)・認証エラー を取得
//   ↓
// 取得したauthStatus(認証確認の状態 と ユーザー種別) の状態・内容ごとに表示内容を分岐してマイページを表示
//   ├─ loading: 認証確認中の案内
//   ├─ error: エラーと再読み込みボタン
//   ├─ signedOut: 通常時は /login へ遷移
//   ├─ guest: マイページ表示(ゲスト向け案内 と 診断開始ボタン)
//   └─ member: マイページ表示(診断開始・履歴・通常ログアウト)
//   ↓
// 診断開始ボタンを表示し、通常ユーザーには履歴リンクを表示
//   ├─ 診断を始める → 診断開始API(POST /api/diagnosis/start) → 質問ページ(/diagnosis/step/1?diagnosisId=...)
//   └─ 履歴を見る   → /history
//   ↓
// 通常ログアウト・ゲスト終了(ユーザー終了操作)
// - 各処理による遷移を優先
// - ゲスト終了失敗後は、自動遷移を止めてエラーを確認可能









"use client";

import StartButton from "@/app/diagnosis/start/StartButton";
import { useRouter } from "next/navigation";
import LinkButton from "@/components/ui/LinkButton";
import Card from "@/components/ui/Card";
// # 認証情報を取得・監視する共通hook を読み込み、使用
import { useSupabaseSession } from "../_hooks/useSupabaseSession";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
// # 通常ユーザーの signOut() を呼ぶためのSupabaseクライアントを読み込み、使用
import { supabase } from "@/lib/supabase/client";
// # ゲスト終了の確認・通信・結果表示を担当するパネル を読み込み
import GuestExitPanel from "@/components/auth/GuestExitPanel";


// ## ページの定義
// - マイページ本文を認証状態に応じて切り替える。
export default function Mypage() {
  const router = useRouter();

  // # 認証情報の取得
  // - 認証(ユーザー)状態を useSupabaseSession(共通hook) から取得
  // - authStatus(認証確認の状態 と ユーザー種別) : 本文の表示分岐に使用するため
  // - token : 通常のログアウトの実行条件に使用するため
  // - errorMessage : useSupabaseSession が返す 認証エラーの errorMessage。
  // このページではauthErrorMessage という名前で扱う。
  const {
    authStatus,
    token,
    errorMessage: authErrorMessage,
  } = useSupabaseSession();


  // ## 通常ユーザーのログアウト状態
  // state : 次の描画に新しい状態を反映する
  // ref : 再描画を起こさず、その場で保存フラグ・値 を変更するだけ

  // # 画面を処理中表示に切り替えるための 状態管理state
  // - ログアウト処理中(true) の間は、マイページ本文の 診断開始ボタン・履歴ボタン を取り外し、代わりに「ログアウトしています...」(処理中の案内)を表示する。
  // - ログアウト処理開始後に新たに本文にある「診断を始める」「履歴を見る」を押すことも防ぐ。
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // # ログアウト失敗時の表示メッセージ 状態管理state
  const [logoutError, setLogoutError] = useState("");

  // # 処理の連続実行 と リダイレクトの競合 を防ぐための状態フラグ・値
  // - ログアウトがすでに開始されたかを即座に確認するための保存フラグを変更するだけ
  // - すでに開始済みの通信を取り消す処理ではない。
  const logoutInProgressRef = useRef(false);

  // # ゲスト終了中に本文を隠すための state
  // -  ゲスト終了中は、本文を隠し、終了パネルだけを残すため
  const [isExitingGuest, setIsExitingGuest] = useState(false);
  // # ゲスト終了開始を即座に処理側へ反映するための状態フラグ・値
  // - ゲスト終了開始を即座に処理側へ反映するための保存フラグを変更するだけ
  const guestExitInProgressRef = useRef(false);

  // # ゲスト終了失敗後の案内表示 と 自動遷移 の状態管理 state
  // - ゲスト終了失敗後は、自動遷移を抑止し、エラーを隠さないため
  const [hasGuestExitFailed, setHasGuestExitFailed] = useState(false);

  // # 非同期処理完了後にページを離れていた際に、古い非同期処理による状態更新や画面遷移 を防ぐためのフラグ・値
  // - このコンポーネントの後続処理を進めてよいか確認するための保存フラグを変更するだけ
  // - ログアウト通信中にユーザーが別ページへ移動した場合、遅れて完了した処理で再びトップへ移動させないようにする。
  // - 画面側の後続処理を止める仕組み。すでに送信したログアウト自体をキャンセルするものではない。
  const isMountedRef = useRef(false);

  // # ページが存在しているかを管理
  // - 初回マウント と このコンポーネントがマウントされるごとに実行するEffect
  // - マウント時に後続処理を許可し、クリーンアップ時に許可を解除する。
  // - 開発時のStrict Modeでは、セットアップとクリーンアップが追加実行される。
  useEffect(() => {
    // # フラグ・値 を true にして後続処理を実行して良い状態にする
    isMountedRef.current = true;

    return () => {
      // # クリーンアップ時に、フラグ・値 を false に戻して後続処理を実行してはいけない状態にする
      isMountedRef.current = false;
    };
  }, []);


  // # GuestExitPanel からの処理状態の通知を受け取る。
  // - true : ゲスト終了処理開始した。
  // - false : ゲスト終了処理を確認できず、ゲスト終了処理の失敗時にゲスト終了処理中状態を解除した。
  // - ゲスト終了成功時は、false を通知せず、true を維持したままパネル側がトップページ(/)へ遷移を実行する。
  // - setHasGuestExitFailed(!busy);
  // このパネルからの false通知は失敗を意味する処理
  const handleGuestBusyChange = (busy: boolean) => {
    guestExitInProgressRef.current = busy;
    setIsExitingGuest(busy);
    setHasGuestExitFailed(!busy);
  };



// ## 通常の未ログイン時だけを判定して、ログイン画面(/login)へ自動遷移する。

  // # 認証確認が終わり、このコンポーネント内での処理進行中のフラグ・状態 があるかどうか確認し、
  // authStatus の値を判定し、ログインページ(/login) へ遷移する
  // # 通常の未ログイン状態時(authStatus === "signedOut")はログインページ(/login)へ遷移する
  // # マイページ(/mypage)で 通常ログアウト処理中・ゲスト終了処理中 は、各終了処理による遷移(トップページへの遷移)を優先する。
  // -  ゲスト終了処理失敗後は、エラーを確認できるよう、通常の未ログインリダイレクト処理(ログインページ(/login)への自動遷移)を中止する。この画面に残る。
  // # ログアウト成功後のトップページ(/)への遷移は、handleLogout で行う


  // # 認証状態 や 処理状態に応じて遷移を判断する Effect
  // - 初回 と 列挙した依存配列[...]の値が変化する度、このEffect を実行する。
  useEffect(() => {
    // # 条件(if(...))のどれかが成立すれば、ログイン画面への自動遷移を止める
    // - 条件 : 遷移を止める理由
    // - authStatus !== "signedOut" : 未ログインと確定していない。(未ログイン以外の状態の可能性)
    // - isLoggingOut : 通常ログアウトの処理中
    // - logoutInProgressRef.current : 通常ログアウトが開始済み
    // - isExitingGuest : ゲスト終了の処理中
    // - guestExitInProgressRef.current : ゲスト終了が開始済み
    // - hasGuestExitFailed : 終了失敗時のエラーを確認してもらう必要がある
    if (authStatus !== "signedOut" || isLoggingOut || logoutInProgressRef.current || isExitingGuest || guestExitInProgressRef.current || hasGuestExitFailed) {
      return;
    }

    // # 上記の条件(if(...))に該当しなかった場合だけ、`/login` へ遷移する。
    router.replace("/login");
  }, [authStatus, isLoggingOut, isExitingGuest, hasGuestExitFailed, router,]);


  // # 通常ユーザー専用のログアウト開始処理
  // - ゲスト終了処理とは分ける。既存の localスコープ を維持する。
  const handleLogout = async () => {
    // # ログアウト開始できない条件(if(...))を判定し、条件に該当する場合、ログアウト実行、開始しない。
    // - 通常ユーザーかどうか確認
    // - ページ離脱済み・処理中・通常ユーザー以外・tokenなしの場合はログアウト開始しない。
    // - 連打や認証情報がない状態での実行を防ぐ
    if (!isMountedRef.current || logoutInProgressRef.current || guestExitInProgressRef.current || authStatus !== "member" || !token) {
      return;
    }

    // # ログアウト処理開始済み(true) の状態に フラグ・値 を 切り替える。
    // - 連続実行を防ぐため
    logoutInProgressRef.current = true;
    // # 画面表示をログアウト中(true) の状態へ切り替える
    setIsLoggingOut(true);
    // # 前回のログアウト失敗メッセージを削除する
    setLogoutError("");

    // # ログアウトの実行 と ログアウト成功時の遷移
    try {
      // # 現在の session をログアウトする処理
      // - アカウント や 診断データの削除は行わない。
      // # `scope: "local",`
      // - ログアウト対象を現在のsession に指定する。
      const { error } = await supabase.auth.signOut({
        scope: "local",
      });

      // # 通信中にページを離れていた場合は、後続の状態更新・遷移 をしない。
      // - ページの後続処理を進められない状態かを確認する。
      if (!isMountedRef.current) {
        return;
      }

      // # ログアウト処理(signOut)失敗として Supabase から error が返された場合、
      // 例外として投げて catch で扱い、処理する。
      if (error) {
        throw error;
      }

      // # ログアウト処理(signOut)成功時は処理中状態を維持してトップページ(/)へ遷移する
      // - ここで解除すると、`/login` への遷移と競合する可能性があるため
      router.replace("/");
    // # 通常のログアウトの失敗処理
    // - ログアウト処理失敗時(error)はトップページへ自動遷移せず、ログアウト処理中状態を解除する
    // - Supabaseから返された error と、例外として発生した失敗を catch で扱う。
    // - ただし、その時点ですでに session がなくなっていれば、共通フックの状態に従って /login へ自動遷移実行される。
    } catch {
      // # ログアウト処理失敗時(error)もページを離れていないか確認
      // - !isMountedRef.current = isMountedRef.current が false = 後続処理を許可していない状態(ページ離脱している状態)
      // - isMountedRef(後続処理を進めてよいかどうかのフラグ)の 値(current) を確認し、isMountedRef.current が false の場合、
      // この処理による後続の処理(状態更新・ページ遷移)を中止。
      if (!isMountedRef.current) {
        return;
      }

      setLogoutError("ログアウトに失敗しました。時間をおいて再度お試しください。");

      // ## 失敗時だけログアウト処理中表示状態を解除し、session が残っていれば再試行できるようにする。

      // # 連続実行を防いでいた、ログアウト開始済みフラグ を解除。再試行可能状態にする。
      logoutInProgressRef.current = false;
      // # ログアウト処理中表示状態を解除
      setIsLoggingOut(false);
    }
  };


  // ## ページの外枠 と 処理中表示

  return (
    // # マイページ の 内容を表示する箱の幅 を ログイン・新規登録画面と同じ幅に制限する
    // - max-w-md: 最大幅 を 約448px に制限している
    <main className="mx-auto w-full max-w-md px-4 py-8 sm:px-6 sm:py-10">
      {/*
        # ゲスト終了処理中表示状態では無い(!isExitingGuest) 場合、マイページ本文を表示する
        - ゲスト終了処理中表示状態の場合、本文を隠し、表示しない。ゲスト終了パネルは残し、表示する。
      */}
      {!isExitingGuest && (
        <div>
          {/*
            # 通常ログアウト処理中状態 の場合の 読み込み中表示
            - 通常ログアウト処理中状態(isLoggingOut) かどうかを判定
          */}
          {isLoggingOut ? (
            <p role="status" className="text-sm text-muted">
              ログアウトしています...
            </p>
          // # ゲスト終了処理に失敗した状態 の場合の 表示
          // - ゲスト終了処理に失敗(hasGuestExitFailed) かどうかを判定
          ) : hasGuestExitFailed ? (
            <p role="status" className="text-sm leading-6 text-muted">
              ゲスト利用の終了を確認できませんでした。<br/>
              下のエラー案内を確認してください。<br/>
              状態を確認するには、ページを再読み込みしてください。
            </p>
          // # 認証(ユーザー)状態が確認中状態 の場合の 読み込み中表示
          // - 現在の認証(ユーザー)状態が 確認中(loading) かどうかを判定
          ) : authStatus === "loading" ? (
            <p role="status" className="text-sm text-muted">
              ユーザー情報を確認しています。
            </p>
          // # 認証(ユーザー)状態確認失敗エラー状態 の場合の エラー表示
          // - 現在の認証(ユーザー)状態を 確認失敗(error) かどうかを判定
          ) : authStatus === "error" ? (
            <div className="space-y-3">
              <ErrorMessage>
                {authErrorMessage ?? "ユーザー情報を確認できませんでした。"}
              </ErrorMessage>

              <Button
                type="button"
                variant="secondary"
                onClick={() => window.location.reload()}
              >
                再読み込みして確認する
              </Button>
            </div>
          // # 認証(ユーザー)状態が未ログイン状態 の場合の ログイン画面への 遷移中表示
          // - 現在の認証(ユーザー)状態が 未ログイン(signedOut) かどうかを判定
          ) : authStatus === "signedOut" ? (
            <p role="status" className="text-sm text-muted">
              ログイン画面へ移動しています...
            </p>
          ) : (
            // # 認証済みのゲスト・通常ユーザー向けの本文(見出し ・ ユーザー別の説明)を表示
            // - 以下は認証状態が認証済み(guest or member)状態の場合の画面表示
            <>
              <header>
                {/* # アプリ名 */}
                <p className="text-sm font-medium text-muted">
                  Nutriflecta
                </p>

                {/* # ページ主見出し */}
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  マイページ
                </h1>

                {/* # 認証状態がゲスト(guest)の状態の場合の追加画面表示分岐 */}
                {authStatus === "guest" ? (
                  <>
                    <p role="status" className="mt-2 text-sm font-semibold text-primary">
                      ゲストとして利用中です
                    </p>

                    <p className="mt-2 text-sm leading-6 text-muted">
                      診断と今回の結果をお試しいただけます。<br />
                      診断履歴と前回比較は通常アカウントで利用できます。<br/>
                      ゲスト利用中の診断結果は、新規登録後のアカウントには引き継がれません。
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm leading-6 text-muted">
                    栄養診断を始めたり、これまでの診断結果を確認できます。
                  </p>
                )}
              </header>

              {/* # 診断を新規作成して質問1へ進むための案内カード */}
              <section className="mt-8">
                <Card>
                  <h2 className="text-lg font-semibold text-foreground">
                    栄養診断
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-muted">
                    現在の生活習慣から、栄養素の傾向を確認できます。
                  </p>

                  {/* # 認証状態がゲスト(guest)の状態の場合の追加画面表示分岐 */}
                  {authStatus === "guest" && (
                    <p className="mt-2 text-sm leading-6 text-muted">
                      「診断を始める」を押すと、新しい診断を作成します。<br/>
                      再診断を開始すると、以前のゲスト診断の結果は閲覧できなくなります。
                    </p>
                  )}

                  {/* # 診断開始ボタン */}
                  <div className="mt-5">
                    <StartButton />
                  </div>
                </Card>
              </section>

              {/*
                # 診断履歴ページへ案内カード
                - 履歴と通常のログアウトは、認証(ユーザー)状態が通常ユーザー(member)だけに表示する
              */}
              {authStatus === "member" && (
                <>
                  <section className="mt-4">
                    <Card>
                      <h2 className="text-lg font-semibold text-foreground">
                        診断履歴
                      </h2>

                      <p className="mt-2 text-sm leading-6 text-muted">
                        過去の診断結果や、前回からの変化を確認できます。
                      </p>

                      {/* # 履歴一覧ページ(`web/app/history/page.tsx`) へ 遷移するためのリンク<LinkButton>...</LinkButton> */}
                      <div className="mt-5">
                        <LinkButton
                          href="/history"
                          variant="secondary"
                          className="w-full"
                        >
                          履歴を見る
                        </LinkButton>
                      </div>
                    </Card>
                  </section>

                  {/*
                    # 通常ログアウト処理失敗状態(logoutError) の場合のエラー表示。
                    - エラーメッセージがある場合だけ、ボタンと説明文を関連付ける。
                   */}
                  <div className="mt-8 space-y-3 border-t border-border pt-6">
                    {logoutError && (
                      <ErrorMessage id="logout-error">
                        {logoutError}
                      </ErrorMessage>
                    )}

                    {/* # ログアウトボタン */}
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      onClick={handleLogout}
                      // # 通常ログアウト失敗状態(logoutError) の場合だけ ボタン と 説明文 を関連づける
                      aria-describedby={logoutError ? "logout-error" : undefined}
                    >
                      ログアウト
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/*
        # 本文を閉じ、ゲスト終了パネルを配置する。
        - 認証状態が変わっても、同じ位置にゲスト終了パネル(GuestExitPanel.tsx)を残す。
        - GuestExitPanel.tsx 自身の表示内容は、GuestExitPanel.tsx で決めている。
        - onBusyChange は GuestExitPanel.tsx から 親コンポーネント(/mypage)へ 終了処理状態を通知するための関数。
        - GuestExitPanel.tsx から ゲスト終了処理の開始・失敗時のゲスト終了処理の解除 の通知(onBusyChange) を親コンポーネント(/mypage) で受け取る。
        - 親コンポーネント(/mypage)は 認証状態 と 通知の値(true / false)に応じて、本文表示と `/login`(ログインページ) への自動遷移を制御する。
        - ゲスト終了表示が必要な場合、GuestExitPanel.tsx が表示する。
        - 常にゲスト終了パネル・ボタン が見えている状況ではない。
      */}
      <div className="mt-8">
        <GuestExitPanel onBusyChange={handleGuestBusyChange} />
      </div>
    </main>
  );
}
