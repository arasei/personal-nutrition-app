// web/components/auth/AuthCacheSync.tsx

// 【全体の概要】
// # 認証変更時のキャッシュ整理 を ページをまたいでも実行するコンポーネント
// - 古いtoken に 対応するSWRデータ を使わせないため





// 【役割】
// # 入口
// - `RootLayout` で 常時配置する `Client Component`。
// - 表示はnull。
// - `useSupabaseSession` と SWRの `mutate` を 利用する。

// # 処理
// - 前回token を ref で保持し、初期確認完了後に token変更 を検知する。
// - 旧token を 持つ2要素配列key のうち、`diagnosis-history` と `/api/diagnosis/…/result` に一致するキャッシュ を `undefined` にして、再取得を止める。

// # 境界・失敗時
// - 前回token無し・変化無し の場合、処理を省略する。
// - 対象 は 指定したSWRのkey。
// - キャッシュ整理失敗は consoleへ記録する。
// - 質問・履歴詳細 は それぞれのkey付きstate と fetch中断 で切替を扱う。

// # 変更の影響
// - 診断結果・診断履歴一覧 の SWR key を変更するときは `isDiagnosisCacheForToken` の条件も見直す。





// 【ポイント】
// # このコンポーネント(`/AuthCacheSync.tsx`)は、SWR内の 古いtoken の 取得済みデータ を使わせないためのキャッシュ整理を行う。
// - ブラウザ側 で 動くファイル
// - ブラウザ内のすべての情報を完全消去する処理ではない。

// # キャッシュ整理
// - 以前取得したデータを、別の認証状態で表示しないための処理
// - このコンポーネントのみに安全性を依存せず、key分離 と 各画面の表示制御を併用する。
// - 古いtokenに対応するデータだけが対象
// - 新しくログインしたアカウントのキャッシュには触れない
// - `revalidate: false` により、キャッシュ削除直後 に 古い認証情報で再取得しない
// - `localStorage.clear()` は使用しない
// - DBの履歴は削除しない



"use client"


import { useSupabaseSession } from "@/app/_hooks/useSupabaseSession";
import { useEffect, useRef } from "react";
import { useSWRConfig } from "swr";



// # 指定された古いtoken に 属する診断関連 の SWR key かどうかを判定する
function isDiagnosisCacheForToken(
  key: unknown,
  previousToken: string,
): boolean {
  if (!Array.isArray(key) || key.length !== 2) {
    return false;
  }

  const [resource, keyToken] = key;

  if (keyToken !== previousToken || typeof resource !== "string") {
    return false;
  }

  return (
    resource === "diagnosis-history" || /^\/api\/diagnosis\/[^/]+\/result$/.test(resource)
  );
}

export default function AuthCacheSync() {
  const { token, isLoading } = useSupabaseSession();
  const { mutate } = useSWRConfig();

  const previousTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const previousToken = previousTokenRef.current;
    previousTokenRef.current = token;

    // # 初回のページ表示 or `token` に変化がない 場合は処理中止。
    if (!previousToken || previousToken === token) {
      return;
    }

    // # 新しい`token` のキャッシュには触れず、古い`token` のデータだけ消す
    // - SWR の `mutate` は、条件に一致するデータを更新できる
    // - 今回は、`undefined` に更新し、再取得しない設定とする
    void mutate(
      (key) => isDiagnosisCacheForToken(key, previousToken),
      undefined,
      { revalidate: false },
    ).catch(() => {
      // # `token` や キャッシュ の中身はログに出さない
      console.error("診断データのキャッシュ整理に失敗しました");
    });
  }, [token, isLoading, mutate]);

  return null;
}
