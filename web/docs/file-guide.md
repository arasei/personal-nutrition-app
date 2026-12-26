# ファイル別仕様・処理ガイド

この文書は、元の一覧に記載された46ファイルを対象に、現在の役割・入出力・処理の順序・関連箇所を説明する。パスは `web/` を基準に記載し、各節の「ソースを開く」から実装へ移動できる。

確認日は2026年11月29日。根拠は作業ディレクトリ内のソースで、未コミットの編集も含む。各節の実装説明の確度は高。実行環境の設定、DBへの適用状況、通信時の実動作は今回の文書作成では未確認。過去の検証内容は [確認記録](./local-auth-check.md)、ゲスト機能の方針は [ゲスト利用の仕様](./guest-usage-spec.md) を参照する。

このガイド自身のパスは `web/docs/file-guide.md`。ファイル索引と各実装の解説を管理し、対象コードの変更時に該当節を更新する。[この文書](./file-guide.md)

## 読み方

- 画面を理解したい場合は、該当する `page.tsx` → 操作用の部品 → 呼び出す `route.ts` の順に読む。
- データを理解したい場合は、`schema.prisma` → 回答保存API → 結果API → `types/diagnosisApi.ts` の順に読む。
- 認証を理解したい場合は、`useSupabaseSession` → 各画面の判定 → `getAuthenticatedUser` → 各APIの所有者・種別判定の順に読む。
- `page.tsx` は画面の入口、`layout.tsx` は画面を包む構造、`route.ts` はHTTPリクエストを受け取る入口として配置されている。
- Client Componentと記したファイルは `"use client"` を持ち、ブラウザーの状態・イベント・認証操作を扱う。API、Prisma処理はサーバー側で実行する。

## 全体の処理のつながり

```text
トップページ
  → 診断開始ページ
      → 未ログインならゲスト認証を明示的に開始
      → 「診断を始める」
          → 開始API
              → 既存のUser を使用し、存在しなければ 新規User作成。
              → 診断開始ごとに新しいDiagnosisを作成。
              → 質問1
                  → 質問API → AnswerForm
                      → 回答API → 回答保存・次の質問
                      → 最終回答でスコア保存・診断完了
                          → 結果API → チャート・ランキング・提案

通常ユーザーのマイページ
  → 履歴一覧API → 履歴画面
      → 履歴詳細API → 詳細・前回比較

各画面のセッション取得
  → Authorization付きのAPI呼び出し
      → Supabaseでトークン検証
          → 各APIで所有者・アクセス条件を照合
              → PrismaでDBを読み書き
```

ゲストの診断開始では `User.currentGuestDiagnosisId` を更新し、結果APIはこの値と要求された診断IDを照合する。履歴APIは通常ユーザーだけを許可する。詳しい条件は各APIの節に記載する。

## ファイル索引

元の一覧の順番で掲載する。解説欄から各節へ移動できる。

| ファイル | 解説 |
|---|---|
| `app/_hooks/useSupabaseSession.ts` | [認証状態を画面に渡すフック](#file-01) |
| `app/api/diagnosis/[diagnosisId]/result/route.ts` | [結果・比較・提案を取得するAPI](#file-02) |
| `app/api/diagnosis/answers/route.ts` | [回答保存と最終スコア計算のAPI](#file-03) |
| `app/api/diagnosis/history/[diagnosisId]/route.ts` | [通常ユーザーの履歴詳細API](#file-04) |
| `app/api/diagnosis/history/route.ts` | [通常ユーザーの履歴一覧API](#file-05) |
| `app/api/diagnosis/start/route.ts` | [診断を新規作成するAPI](#file-06) |
| `app/api/diagnosis/step/route.ts` | [現在の質問を取得するAPI](#file-07) |
| `app/dev/auth-check/AuthCheckPanel.tsx` | [開発用の認証・API確認パネル](#file-08) |
| `app/dev/auth-check/page.tsx` | [開発用確認ページの公開条件](#file-09) |
| `app/diagnosis/[diagnosisId]/result/layout.tsx` | [結果画面の共通外枠](#file-10) |
| `app/diagnosis/[diagnosisId]/result/page.tsx` | [結果チャート・ランキング・提案を表示する画面](#file-11) |
| `app/diagnosis/start/DiagnosisStartActions.tsx` | [認証状態別の診断開始操作](#file-12) |
| `app/diagnosis/start/layout.tsx` | [開始画面の共通外枠](#file-13) |
| `app/diagnosis/start/page.tsx` | [診断開始ページの説明と配置](#file-14) |
| `app/diagnosis/start/StartButton.tsx` | [診断作成リクエストと質問への移動](#file-15) |
| `app/diagnosis/step/[step]/AnswerForm.tsx` | [回答の入力検証・保存・次画面への移動](#file-16) |
| `app/diagnosis/step/[step]/page.tsx` | [質問を取得して回答フォームへ渡す画面](#file-17) |
| `app/diagnosis/step/layout.tsx` | [質問画面の外枠と読み込み境界](#file-18) |
| `app/history/[diagnosisId]/page.tsx` | [履歴詳細と前回比較を表示する画面](#file-19) |
| `app/history/layout.tsx` | [履歴一覧・詳細の共通外枠](#file-20) |
| `app/history/page.tsx` | [履歴一覧を表示する画面](#file-21) |
| `app/login/page.tsx` | [メールアドレス・パスワードのログイン画面](#file-22) |
| `app/mypage/layout.tsx` | [マイページの共通外枠](#file-23) |
| `app/mypage/page.tsx` | [ユーザー別の診断・履歴・終了操作](#file-24) |
| `app/signup/page.tsx` | [新規アカウント登録画面](#file-25) |
| `app/globals.css` | [全画面の色・フォント定義](#file-26) |
| `app/icon.svg` | [アプリのアイコン画像](#file-27) |
| `app/layout.tsx` | [アプリ全体のHTML・フォント・キャッシュ監視](#file-28) |
| `app/page.tsx` | [トップページと機能紹介](#file-29) |
| `components/auth/AuthCacheSync.tsx` | [認証変更時の診断キャッシュ整理](#file-30) |
| `components/auth/AuthEntryGuard.tsx` | [ログイン・登録前の状態確認とゲスト終了案内](#file-31) |
| `components/auth/GuestExitPanel.tsx` | [ゲスト利用終了の確認と実行](#file-32) |
| `components/RadarChart.tsx` | [栄養スコアのレーダーチャート本体](#file-33) |
| `components/SafeRadarChart.tsx` | [チャートを動的に読み込む部品](#file-34) |
| `lib/auth/getAuthenticatedUser.ts` | [API共通のトークン検証](#file-35) |
| `lib/diagnosis/buildScoreDifference.ts` | [今回と前回のスコア差分を整形する関数](#file-36) |
| `lib/diagnosis/recommendationConfig.ts` | [提案対象の閾値と件数](#file-37) |
| `lib/supabase/client.ts` | [ブラウザー側で共有するSupabaseクライアント](#file-38) |
| `lib/supabase/server.ts` | [API側のSupabaseクライアント作成](#file-39) |
| `lib/prisma.ts` | [サーバー側のPrisma接続インスタンス](#file-40) |
| `prisma/migrations/0_init/migration.sql` | [初期DB構造を作るSQL](#file-41) |
| `prisma/migrations/20261026010000_add_current_guest_diagnosis_id/migration.sql` | [今回のゲスト診断IDを保存する列の追加](#file-42) |
| `prisma/migrations/migration_lock.toml` | [マイグレーションのDBプロバイダー情報](#file-43) |
| `prisma/schema.prisma` | [DBモデルと制約の定義](#file-44) |
| `prisma/seed.ts` | [診断質問・栄養素・提案マスタを投入するスクリプト](#file-45) |
| `types/diagnosisApi.ts` | [画面とAPIで共有する通信データの型](#file-46) |

## ファイルごとの解説

<a id="file-01"></a>

### app/_hooks/useSupabaseSession.ts

認証状態を画面に渡すフック。[ソースを開く](../app/_hooks/useSupabaseSession.ts)

**実行場所・利用元** ブラウザーで動く共通フック。診断・履歴・マイページ・認証部品から利用する。

**処理の順序** `onAuthStateChange` を購読し、初期状態を `getSession()` で取得する。初期取得より先に認証イベントが届いた場合はイベント側の状態を優先する。アンマウント時は購読解除し、遅れて完了した取得結果を反映しない。

**戻り値** `session`、`isLoading`、`token`、`authStatus`、`isGuest`、`isMember`、`errorMessage`。`session === undefined` は確認中、`null` はセッションなし。`authStatus` は `loading / signedOut / guest / member / error` のいずれかになる。

**判定・失敗時** `user.is_anonymous` が厳密に `true` ならゲスト、`false` なら通常ユーザー。取得エラーと種別不明は `error`。呼び出し元が `authStatus` を見るか、`token` と `isLoading` のみを見るかでエラー時の画面動作が異なる。各呼び出しで状態と購読を持ち、Supabaseクライアントは共有する。

<a id="file-02"></a>

### app/api/diagnosis/[diagnosisId]/result/route.ts

結果・比較・提案を取得するAPI。[ソースを開く](../app/api/diagnosis/%5BdiagnosisId%5D/result/route.ts)

**入口・入出力** `GET /api/diagnosis/[diagnosisId]/result`。成功時はHTTP 200で `ranking`、`recommendations`、`canCompare`、`diffRanking` と `success: true` を返す。

**取得条件** 認証とユーザー種別確認後、本人所有・`COMPLETED` の診断を取得する。ゲストには、関連する `User.currentGuestDiagnosisId` と要求IDの一致条件も追加する。診断やスコアがない場合は404。

**ランキングと比較** 保存スコアを低い順、同点なら栄養素ID順に返す。通常ユーザーは、今回より `createdAt` が小さい完了診断のうち最新を前回として取得し、`buildScoreDifference` で比較する。通常ユーザーの初回も `canCompare: true` となり、各項目の `hasPrevious` はfalse。ゲストには `canCompare: false, diffRanking: null` を返す。

**提案** `recommendationConfig` の閾値未満のランキングから上限件数までを選ぶ。提案文・食品との関連・料理との関連を並列取得し、栄養素ごとに `foodItems / actionItems / ingredients / recipes` へまとめる。対象なしでは空配列。関連項目がない場合も配列は空になる。

**失敗時・関連** 認証失敗401、種別不明403、ID不足400、結果・スコア不在404、例外500。結果ページ、型定義、提案設定、スコア差分関数、DBマスタと連動する。

<a id="file-03"></a>

### app/api/diagnosis/answers/route.ts

回答保存と最終スコア計算のAPI。[ソースを開く](../app/api/diagnosis/answers/route.ts)

**入口・入出力** `POST /api/diagnosis/answers`。JSONで `diagnosisId`、`questionId`、`value`、`order` を受け取る。成功時はHTTP 200で `{ success: true, nextHref }` を返す。

**入力と権限の確認** 認証後、JSON、必須ID、1〜3の整数回答、整数の順番を検査する。本人の未完了診断、`currentStep === order`、質問数の範囲、質問IDと順番の一致を確認する。

**途中の回答** トランザクション内で診断ID・質問IDの組を使って `DiagnosisAnswer.upsert` し、`currentStep` を1進める。次の質問URLを返す。

**最後の回答** 回答保存 → 回答件数と全質問数の一致確認 → `buildQuestionMap` で質問と栄養素を対応付け → `buildScoreRows` で栄養素別に平均を計算 → 当該診断の既存スコア削除・再作成 → `COMPLETED`、`completedAt`、最終ステップ更新。この一連をトランザクションで実行し、結果URLを返す。

**計算式** `Math.round(((3 - 栄養素ごとの平均回答値) / 2) * 100)`。回答値1は100点、2は50点、3は0点になる。同じ栄養素に複数の質問がある場合は平均する。質問から栄養素を引けない回答は集計でスキップする。スコアはこのアプリの計算規則に従う値。

**失敗時・境界** 認証失敗401、診断不在404、入力・進捗・質問不一致や全問未回答・スコア計算結果なしは400、その他は500。事前の進捗確認はトランザクションの外にある。同時送信への保証は、この構造だけから断定できない。フロントの連打防止は `AnswerForm` が担当する。

<a id="file-04"></a>

### app/api/diagnosis/history/[diagnosisId]/route.ts

通常ユーザーの履歴詳細API。[ソースを開く](../app/api/diagnosis/history/%5BdiagnosisId%5D/route.ts)

**入口・入出力** `GET /api/diagnosis/history/[diagnosisId]`。成功時は `id / createdAt / nutrientScores / topNutrients / lowNutrients / differences` と `success: true` をHTTP 200で返す。

**処理の順序** 認証と通常ユーザー判定 → 本人の完了診断・スコア取得 → 作成日時が今回より前の最新完了診断を取得 → 栄養素ごとの表示データを作成する。

**整形規則** `nutrientScores` は高得点順。`topNutrients` は高い順に最大3件、`lowNutrients` は低い順に最大3件。`differences` は栄養素IDで前回と照合し、`current / previous / diff / hasPrevious / diffLabel` を持つ。前回値なしでは `previous` と `diff` がnull。

**失敗時・関連** 認証失敗401、ゲストや種別不明403、ID不足400、診断・スコア不在404、例外500。比較の基準時刻は `createdAt`。履歴詳細ページと `buildScoreDifference` が主な関連先。

<a id="file-05"></a>

### app/api/diagnosis/history/route.ts

通常ユーザーの履歴一覧API。[ソースを開く](../app/api/diagnosis/history/route.ts)

**入口・入出力** `GET /api/diagnosis/history`。HTTP 200で `{ success: true, histories }` を返す。各要素は `id`、ISO文字列の `createdAt`、`lowNutrients`。

**処理の順序** 認証 → `is_anonymous === false` の確認 → 本人の完了診断を作成日時の降順で取得 → スコアを昇順に並べ、低い栄養素を最大3件にまとめる。

**空結果・失敗時** 診断が0件なら成功と空配列。認証失敗401、ゲストや種別不明403、例外500。現実装は対象履歴を全件取得する。

**関連** `/history` がSWRで呼び出す。件数制限やページ分割を加える場合は `GetDiagnosisHistoryResponse` と履歴画面を合わせて更新する。

<a id="file-06"></a>

### app/api/diagnosis/start/route.ts

診断を新規作成するAPI。[ソースを開く](../app/api/diagnosis/start/route.ts)

**入口・入出力** `POST /api/diagnosis/start`。Authorizationヘッダーで認証し、ボディは読み取らない。成功時はHTTP 201で `{ success: true, diagnosisId }` を返す。`StartButton` から呼び出す。

**処理の順序** `getAuthenticatedUser` → ユーザー種別判定 → Prismaトランザクション → 診断IDの返却。`User` を認証ユーザーIDで `connectOrCreate` し、`Diagnosis` に `currentStep=1`、`status=IN_PROGRESS`、`startedAt` を保存する。

**ゲスト固有の処理** 同じトランザクションで `User.currentGuestDiagnosisId` を新しい診断IDに更新する。これが結果APIで閲覧を許す「今回の診断」の参照先になる。呼び出しごとに新しい診断を作る。

**失敗時・変更の影響** 認証失敗は401、ユーザー種別不明は403、例外は500。トランザクション内の作成・更新はまとめて確定する。開始処理を変える場合は結果APIのゲスト判定も確認する。

<a id="file-07"></a>

### app/api/diagnosis/step/route.ts

現在の質問を取得するAPI。[ソースを開く](../app/api/diagnosis/step/route.ts)

**入口・入出力** `GET /api/diagnosis/step?diagnosisId=…&step=…`。成功時はHTTP 200で `success`、`diagnosisId`、`question { id, questionText, order }`、`total`、`isLast` を返す。

**処理の順序** 認証 → ID・正の整数ステップの検証 → 本人の診断検索 → 完了状態と `currentStep` の照合 → DBの全質問数取得 → `DiagnosisQuestion.order` で質問取得。最後の質問かは `stepNum === total` で判定する。

**アクセス条件** 本人所有の未完了診断で、URLのステップが保存済みの現在位置と一致することが必要。現実装のゲスト用 `currentGuestDiagnosisId` の照合は結果APIにあり、このAPIは所有者と進捗を照合する。

**失敗時** 認証失敗401。入力不足・不正・完了済み・ステップ不一致400。診断や質問がない、質問数0、範囲外のステップは404。例外は500。画面側は戻り値のメッセージを表示する。

<a id="file-08"></a>

### app/dev/auth-check/AuthCheckPanel.tsx

開発用の認証・API確認パネル。[ソースを開く](../app/dev/auth-check/AuthCheckPanel.tsx)

**入口・状態** `/dev/auth-check` 内のClient Component。認証種別、ユーザーID、Supabase接続先URLを表示する。認証状態・ユーザーID・トークンをReactのkeyに含め、変化時に入力・結果を初期化する。

**操作** セッション不在を確認して匿名認証を開始する操作、`scope: local` の終了操作、履歴一覧・履歴詳細・結果・質問・回答APIの確認操作を持つ。トークンなしでの送信も選択できる。

**リクエストと結果** 質問取得は質問1、回答保存は `order: 1, value: 1` 固定。`credentials: omit` で送信し、HTTPステータス・パス・本文を表示する。JSON以外の本文も文字列として扱う。回答保存操作は実際のDB更新を伴う。

**失敗時・関連** `operate` が実行中状態と共通エラーを管理し、重複実行を防ぐ。アンマウント時にfetchを中断する。利用可能な環境は親の `page.tsx` が制限する。接続先は環境変数から決まり、表示上の「旧Supabase」という文言だけで接続先は確定しない。

<a id="file-09"></a>

### app/dev/auth-check/page.tsx

開発用確認ページの公開条件。[ソースを開く](../app/dev/auth-check/page.tsx)

**入口** `/dev/auth-check` のServer Component。`dynamic = "force-dynamic"` を指定する。

**処理** `NODE_ENV` が `development` の場合に `AuthCheckPanel` を返す。それ以外は `notFound()` を呼ぶ。

**関連・確認点** 実際の操作は子パネルにある。このページの環境判定を変更する際は、認証情報の表示と回答保存の検証操作がどの環境から利用可能になるかを確認する。

<a id="file-10"></a>

### app/diagnosis/[diagnosisId]/result/layout.tsx

結果画面の共通外枠。[ソースを開く](../app/diagnosis/%5BdiagnosisId%5D/result/layout.tsx)

**入口・入力** `/diagnosis/[diagnosisId]/result` を包むServer Component。`DiagnosisResultLayout` が `children: ReactNode` を受け取る。

**描画** 画面高以上の縦並びコンテナーに `SiteHeader variant="member"`、`flex-1` の本文領域、`SiteFooter` を配置する。子ページが本文の幅や内容を決める。

**関連・変更の影響** ヘッダーvariantは共通部品への表示指定。認証とデータアクセスの判定はページ・API側にある。外枠やヘッダーの変更はこのルート配下の画面に適用される。

<a id="file-11"></a>

### app/diagnosis/[diagnosisId]/result/page.tsx

結果チャート・ランキング・提案を表示する画面。[ソースを開く](../app/diagnosis/%5BdiagnosisId%5D/result/page.tsx)

**入口・取得** `/diagnosis/[diagnosisId]/result` のClient Component。SWRのkeyを `[結果APIのURL, token]` とし、認証確認後に取得する。fetchは `cache: no-store`、SWRは `keepPreviousData: false` と `shouldRetryOnError: false` を指定する。

**表示** `SafeRadarChart`、低スコア順ランキング、食品のヒント、具体的な食品・料理、生活習慣のヒントを表示する。提案全体が空の場合は見直し候補がない旨を表示し、各提案の空カテゴリは描画しない。

**比較条件** APIの `canCompare` がtrueのときだけ差分を栄養素IDで照合して表示する。falseなら通常アカウントで比較を利用できる旨を表示する。

**失敗時・現在の導線** トークンなしはログインへ移動。取得エラーやデータ不在はマイページへのリンク付きで表示する。末尾の「今回の履歴詳細を見る」は現実装でゲストにも表示される。ゲスト向け登録案内を加える際の変更対象になる。SWRキャッシュの整理は `AuthCacheSync` が担当する。

<a id="file-12"></a>

### app/diagnosis/start/DiagnosisStartActions.tsx

認証状態別の診断開始操作。[ソースを開く](../app/diagnosis/start/DiagnosisStartActions.tsx)

**入口・構成** 開始ページが呼ぶClient Component。`DiagnosisStartContent` と `GuestExitPanel` を配置し、終了中は開始側の内容を取り外す。

**表示条件** 確認中は待機表示、認証エラーはエラーと再読み込み、未ログインは `GuestStartButton`、ゲストは結果引継ぎと再診断の注意を添えた `StartButton`、通常ユーザーは `StartButton` を表示する。

**ゲスト開始** クリック後に `getSession()` を再確認し、既存セッションがある場合は案内して終了する。セッションがない場合に `signInAnonymously()` を実行し、返されたトークンと匿名ユーザーであることを確認する。認証イベントによってゲスト向け表示に切り替わり、その後の「診断を始める」で診断を作成する。

**失敗時・競合対策** `inFlightRef` による連打防止とマウント状態の確認を行う。認証取得・匿名認証のエラーを表示し、開始中はログイン・登録リンクを隠す。

<a id="file-13"></a>

### app/diagnosis/start/layout.tsx

開始画面の共通外枠。[ソースを開く](../app/diagnosis/start/layout.tsx)

**入口・入力** `/diagnosis/start` を包むServer Component。`DiagnosisStartLayout` が `children: ReactNode` を受け取る。

**描画** 画面高以上の縦並びコンテナーに `SiteHeader variant="diagnosis"`、`flex-1` の本文領域、`SiteFooter` を配置する。子ページが本文の幅や内容を決める。

**関連・変更の影響** ヘッダーvariantは共通部品への表示指定。認証とデータアクセスの判定はページ・API側にある。外枠やヘッダーの変更はこのルート配下の画面に適用される。

<a id="file-14"></a>

### app/diagnosis/start/page.tsx

診断開始ページの説明と配置。[ソースを開く](../app/diagnosis/start/page.tsx)

**入口** `/diagnosis/start` のServer Component。見出し、診断の説明、開始カード、トップへ戻るリンクを配置する。

**処理の分担** 認証状態に応じた表示と開始・終了操作は `DiagnosisStartActions` に任せる。カード内にこの部品を配置し、外枠は同階層の `layout.tsx` が構成する。

**変更の影響** 説明文やページ幅はこのファイル、ボタンの認証条件や通信失敗表示は `DiagnosisStartActions` と `StartButton` を確認する。

<a id="file-15"></a>

### app/diagnosis/start/StartButton.tsx

診断作成リクエストと質問への移動。[ソースを開く](../app/diagnosis/start/StartButton.tsx)

**入口・入力** 開始ページとマイページで使うClient Component。フックからトークンと確認中フラグを取得し、それらをkeyとして `StartButtonContent` を作る。

**処理** クリック → 認証確認 → Authorization付きで開始APIへPOST → HTTPと `success`、`diagnosisId` を確認 → `/diagnosis/step/1?diagnosisId=…` に移動する。トークンなしならエラーを設定してログインへ移動する。

**状態管理** 実行中はボタンを無効化。`AbortController` とマウント状態で古い応答を除外し、トークン変更時やアンマウント時にfetchを中断する。遷移開始後も連打防止状態を維持する。

**失敗時** APIメッセージまたは共通エラーを表示し、遷移していなければ再操作できるようにする。fetchの中断後も、サーバーで既に確定した診断作成は残り得る。

<a id="file-16"></a>

### app/diagnosis/step/[step]/AnswerForm.tsx

回答の入力検証・保存・次画面への移動。[ソースを開く](../app/diagnosis/step/%5Bstep%5D/AnswerForm.tsx)

**入力** `diagnosisId / questionId / order / isLast`。トークンなどと合わせたkeyで内部フォームを作り、診断・質問・認証の切替時に入力を初期化する。

**フォーム** React Hook Formで選択値 `answer` を管理する。選択肢は1「あまり当てはまらない」、2「どちらとも言えない」、3「当てはまる」。未選択をundefined、選択を数値に変換し、必須かつ選択肢に含まれる値か検証する。

**送信** 回答APIへJSONとAuthorizationヘッダーを送る。HTTP・`success`・`nextHref` を確認して移動する。ボタン文言は途中で「次へ」、最終問で「結果を見る」。

**失敗時・状態管理** 検証エラーやAPIメッセージを表示する。確認中・送信中・保存中は入力と送信を無効化し、AbortControllerで重複送信と古い応答の反映を抑止する。保存確定後に応答を受け取れなかった場合の再送は、APIの現在ステップ検査の影響を受ける。

<a id="file-17"></a>

### app/diagnosis/step/[step]/page.tsx

質問を取得して回答フォームへ渡す画面。[ソースを開く](../app/diagnosis/step/%5Bstep%5D/page.tsx)

**入口・入力** `/diagnosis/step/[step]?diagnosisId=…` のClient Component。URLのstepと診断IDを読み、ID存在と正の整数ステップを検査する。

**取得と表示** トークン・診断ID・ステップを組にした `requestKey` を作り、質問APIを `cache: no-store` で取得する。一致するkeyのデータだけを表示し、質問文、進捗、`AnswerForm` を描画する。フォームには診断ID、質問ID、順番、最終問フラグを渡す。

**認証・失敗時** 認証確認後にトークンがなければログインへ移動する。取得中は `PageLoading`、入力・通信・APIエラーはメッセージとマイページへのリンクを表示する。

**状態管理** パラメーターやトークンの変化・アンマウント時にfetchを中断する。表示質問が変わるとフォームのkeyも変わる。画面からのステップ飛ばしはAPI側でも検査される。

<a id="file-18"></a>

### app/diagnosis/step/layout.tsx

質問画面の外枠と読み込み境界。[ソースを開く](../app/diagnosis/step/layout.tsx)

**入口・入力** `/diagnosis/step/[step]` を包むServer Component。`DiagnosisStepLayout` が `children: ReactNode` を受け取る。

**描画** 画面高以上の縦並びコンテナーに `SiteHeader variant="diagnosis"`、`flex-1` の本文領域、`SiteFooter` を配置する。子ページが本文の幅や内容を決める。

**関連・変更の影響** ヘッダーvariantは共通部品への表示指定。認証とデータアクセスの判定はページ・API側にある。外枠やヘッダーの変更はこのルート配下の画面に適用される。

**読み込み** 本文を `Suspense` で包み、待機中は `PageLoading` の「診断画面を読み込み中...」を表示する。質問APIの取得待ちは子ページ側でも扱う。

<a id="file-19"></a>

### app/history/[diagnosisId]/page.tsx

履歴詳細と前回比較を表示する画面。[ソースを開く](../app/history/%5BdiagnosisId%5D/page.tsx)

**入口・取得** `/history/[diagnosisId]` のClient Component。診断IDとトークンを組にした `requestKey` を作り、履歴詳細APIを取得する。keyが一致する結果だけを表示する。

**表示** 診断日、`SafeRadarChart`、全栄養素、高スコア・低スコア各最大3件、前回との差分を描画する。`nutrientScores` をチャート入力に変換し、前回値は `??` で判定して0点を保持する。

**失敗時** 認証確認後にトークンがなければログインへ移動する。API・通信・IDエラーはメッセージと履歴一覧リンクを表示する。ゲスト専用UI分岐はなく、APIの403メッセージを表示する。

**状態管理・関連** パラメーターや認証の変化時にAbortControllerで古いfetchを中断する。SWRを使わず、key付きのReact stateで結果を持つ。対応する履歴詳細APIと共通差分関数を合わせて読む。

<a id="file-20"></a>

### app/history/layout.tsx

履歴一覧・詳細の共通外枠。[ソースを開く](../app/history/layout.tsx)

**入口・入力** `/history と /history/[diagnosisId]` を包むServer Component。`HistoryLayout` が `children: ReactNode` を受け取る。

**描画** 画面高以上の縦並びコンテナーに `SiteHeader variant="member"`、`flex-1` の本文領域、`SiteFooter` を配置する。子ページが本文の幅や内容を決める。

**関連・変更の影響** ヘッダーvariantは共通部品への表示指定。認証とデータアクセスの判定はページ・API側にある。外枠やヘッダーの変更はこのルート配下の画面に適用される。

<a id="file-21"></a>

### app/history/page.tsx

履歴一覧を表示する画面。[ソースを開く](../app/history/page.tsx)

**入口・取得** `/history` のClient Component。SWRで `["diagnosis-history", token]` をkeyに履歴APIを取得する。fetchにAuthorizationと `cache: no-store` を指定する。

**表示** 作成日時を `ja-JP` の日付表記にし、各診断の低スコア栄養素を表示する。診断カードから `/history/[diagnosisId]` へ移動する。履歴が空なら「まだ診断履歴がありません。」を表示する。

**認証・失敗時** トークンなしはログインへ移動する。ゲスト専用の分岐はこのページにないため、ゲストのトークンでもAPIに問い合わせ、403のメッセージをエラー表示する。登録ボタンを含む専用案内は今後の変更対象。

**関連・更新時** `GetDiagnosisHistoryResponse` と一覧APIを参照する。結果ページと異なり、このSWR呼び出しにはエラー再試行停止の個別設定がない。日付は診断の作成日時を使う。

<a id="file-22"></a>

### app/login/page.tsx

メールアドレス・パスワードのログイン画面。[ソースを開く](../app/login/page.tsx)

**入口・構成** `/login` のClient Component。`LoginPage` が `AuthEntryGuard destination="/login"` で `LoginForm` を包む。

**処理** メールアドレスとパスワードを入力 → `getSession()` で現在の状態を再確認 → セッションなしの場合に `signInWithPassword` を実行。成功後の通常ユーザー状態をガードが検知し、マイページへ移動する。

**入力と失敗時** メール形式と必須条件はHTML入力属性で指定する。`email_not_confirmed` には確認メールの案内、それ以外の認証エラーには入力内容の案内、例外には共通メッセージを表示する。送信時に既存セッションまたは取得エラーがある場合は再読み込みを案内する。

**状態管理** 送信中フラグとrefで重複送信を防ぎ、アンマウント後の応答を反映しない。ゲスト終了処理は `AuthEntryGuard` と `GuestExitPanel` にある。

<a id="file-23"></a>

### app/mypage/layout.tsx

マイページの共通外枠。[ソースを開く](../app/mypage/layout.tsx)

**入口・入力** `/mypage` を包むServer Component。`MypageLayout` が `children: ReactNode` を受け取る。

**描画** 画面高以上の縦並びコンテナーに `SiteHeader variant="member"`、`flex-1` の本文領域、`SiteFooter` を配置する。子ページが本文の幅や内容を決める。

**関連・変更の影響** ヘッダーvariantは共通部品への表示指定。認証とデータアクセスの判定はページ・API側にある。外枠やヘッダーの変更はこのルート配下の画面に適用される。

<a id="file-24"></a>

### app/mypage/page.tsx

ユーザー別の診断・履歴・終了操作。[ソースを開く](../app/mypage/page.tsx)

**入口・表示** `/mypage` のClient Component。`authStatus` を使い、確認中、認証エラー、未ログイン、ゲスト、通常ユーザーを分岐する。未ログインは終了処理中・失敗状態などを除きログインへ移動する。

**診断と履歴** 認証済みなら `StartButton` を表示する。ゲストには引継ぎ不可と再診断後の旧結果の閲覧制限を説明する。履歴カードと通常ログアウトボタンは通常ユーザーに表示する。

**終了操作** 通常ログアウトは `signOut({ scope: "local" })` が成功するとトップへ移動する。ゲスト終了は `GuestExitPanel` に委譲し、終了中は本文を取り外す。ゲスト終了失敗後は `hasGuestExitFailed` を保持して失敗案内を表示する。

**失敗時・関連** 認証エラーは再読み込み、通常ログアウト失敗はメッセージを表示する。各refで処理重複とアンマウント後の反映を抑止する。通常ログアウトとゲスト終了では終了後のセッション再確認の実装が異なり、再確認はゲスト終了パネル側にある。

<a id="file-25"></a>

### app/signup/page.tsx

新規アカウント登録画面。[ソースを開く](../app/signup/page.tsx)

**入口・構成** `/signup` のClient Component。`AuthEntryGuard destination="/signup"` の内側に `SignupForm` を置く。

**処理** メールアドレスとパスワードを入力 → `getSession()` でセッション不在を確認 → `signUp` を実行 → 成功メッセージを設定し入力欄を空にする。HTMLで必須メールとパスワードの `minLength=6` を指定する。

**失敗時** 既存セッションや確認失敗は再読み込みを案内する。登録エラーと例外を画面に表示し、送信refとマウント状態で二重送信・古い応答を抑止する。

**設定との関係** 成功時の文言は本人確認メールを案内する実装。実際のメール確認設定・送信状況はSupabase側の設定に依存し、このファイルだけでは確定できない。通常ユーザー状態になった場合の表示は外側のガードが決める。

<a id="file-26"></a>

### app/globals.css

全画面の色・フォント定義。[ソースを開く](../app/globals.css)

**入口** RootLayoutから読み込むCSS。Tailwindをimportし、`:root` に背景・文字・枠線・主色・状態色の変数を置く。

**処理** `@theme inline` で変数をTailwindの色とフォントに対応付け、`body` に背景、文字色、フォントを適用する。現在は固定の配色を定義する。

**関連・変更の影響** `bg-background`、`text-muted`、`border-border` などのクラスに対応する。色変更時には、独自の色定数を持つ `RadarChart.tsx` とSVGも確認する。フォント変数の定義元は `app/layout.tsx`。

<a id="file-27"></a>

### app/icon.svg

アプリのアイコン画像。[ソースを開く](../app/icon.svg)

**配置・内容** `app` 直下に配置されたアイコン用SVG。40×40のviewBoxに、緑の角丸背景と白い線の図形を描く。

**処理** 静的なベクター画像として扱う。Reactのpropsや状態を持たず、色・パスはSVG属性に直接指定されている。

**変更の影響** アプリのアイコン表現を変える際に編集する。画面内のロゴは別の `AppLogo` 部品として呼び出されているため、ブランド表現を揃える場合は双方を確認する。

<a id="file-28"></a>

### app/layout.tsx

アプリ全体のHTML・フォント・キャッシュ監視。[ソースを開く](../app/layout.tsx)

**入口・入力** 全画面を包むRootLayout。`children` を受け取るServer Component。

**処理** `globals.css` を読み込み、GeistとGeist MonoのCSS変数をbodyに設定する。`html lang="ja"` とアプリ名・説明のmetadataを定義する。

**共通処理** body内で `AuthCacheSync` を配置してから各ページを描画する。認証変更時の診断キャッシュ整理が全画面で利用される。

**変更の影響** metadata、フォント、全体CSS、キャッシュ監視の配置はアプリ全体へ影響する。認証判定や各画面へのリダイレクトは対応するページ・部品に実装されている。

<a id="file-29"></a>

### app/page.tsx

トップページと機能紹介。[ソースを開く](../app/page.tsx)

**入口** `/` のServer Component。共通ヘッダー・フッター、サービス紹介、機能カード、結果プレビューを配置する。

**処理** ローカル配列 `features` をカードへ展開し、`DiagnosisResultPreview` を表示する。主な移動先は `/diagnosis/start` と `/signup`。診断の作成はリンク先の操作で始まる。

**変更の影響** 紹介文、カード構成、入口リンクを扱う。結果プレビューの中身やヘッダーの挙動は呼び出している共通UI部品を参照する。

<a id="file-30"></a>

### components/auth/AuthCacheSync.tsx

認証変更時の診断キャッシュ整理。[ソースを開く](../components/auth/AuthCacheSync.tsx)

**入口** RootLayoutで常時配置するClient Component。表示はnull。`useSupabaseSession` とSWRの `mutate` を利用する。

**処理** 前回トークンをrefで保持し、初期確認完了後にトークン変更を検知する。旧トークンを持つ2要素配列keyのうち、`diagnosis-history` と `/api/diagnosis/…/result` に一致するキャッシュをundefinedにし、再取得を止める。

**境界・失敗時** 前回トークンなし・変化なしなら処理を省略する。対象は指定したSWRのkey。整理失敗はconsoleへ記録する。質問・履歴詳細はそれぞれのkey付きstateとfetch中断で切替を扱う。

**変更の影響** 結果・履歴一覧のSWR keyを変更するときは `isDiagnosisCacheForToken` の条件も見直す。

<a id="file-31"></a>

### components/auth/AuthEntryGuard.tsx

ログイン・登録前の状態確認とゲスト終了案内。[ソースを開く](../components/auth/AuthEntryGuard.tsx)

**入力・利用元** `destination` は `/login` または `/signup`、`children` は各フォーム。ログイン・登録ページが呼び出す。

**表示条件** 未ログインで、ゲスト終了処理中でも終了失敗後でもない場合にchildrenを描画する。確認中は待機表示、認証エラーは再読み込み、ゲストには終了・継続の案内を表示する。

**通常ユーザー** ログインを開いた場合はマイページへ `replace` する。登録を開いた場合はログイン中の案内とマイページへのリンクを表示する。

**終了との連携** `GuestExitPanel` の `onBusyChange(true)` で処理中、失敗時のfalseで `hasExitFailed` を立てる。途中の未ログイン通知でフォームが出ることを防ぐ。失敗後の再読み込みボタンは親が表示し、パネルへ `showReloadButton={false}` を渡す。成功時はパネル側のページ読み直しで遷移する。

<a id="file-32"></a>

### components/auth/GuestExitPanel.tsx

ゲスト利用終了の確認と実行。[ソースを開く](../components/auth/GuestExitPanel.tsx)

**入力・利用元** `onBusyChange` は必須、`destination` は `/` が既定で `/login`・`/signup` も可、`showReloadButton` はtrueが既定。開始画面、マイページ、認証ガードで利用する。

**処理の順序** ゲストか確認 → 利用終了と引継ぎ不可の確認ダイアログ → 処理中通知 → `getSession()` で現在も同じ匿名ユーザーか確認 → `signOut({ scope: "local" })` → 再度 `getSession()` でセッション消失を確認 → 移動する。

**移動方法** トップへは `router.replace`、ログイン・登録へは `window.location.replace` を使う。キャンセル時は終了処理を開始しない。成功時は親へfalseを通知せず、移動まで処理中表示を維持する。

**失敗時** 状態変更、確認エラー、終了エラー、終了後セッション残存を共通エラーで案内し、親へfalseを通知する。ゲスト状態が残れば再実行ボタン、ゲスト以外へ変化していれば設定に応じて再読み込みボタンを表示する。

**処理範囲** Supabaseのセッション終了を扱う。DBに保存した診断レコードの削除や、通常アカウントへの所有者変更を行うコードはこの処理に含まれていない。refで重複処理とアンマウント後の反映を抑止する。

<a id="file-33"></a>

### components/RadarChart.tsx

栄養スコアのレーダーチャート本体。[ソースを開く](../components/RadarChart.tsx)

**入力** `ranking: ResultRankingItem[]` と任意の `compact`。`compact` の既定はfalse。Chart.jsとreact-chartjs-2を使うClient Component。

**処理** 必要なスケール・図形・塗りつぶし・tooltip等を登録し、栄養素名をlabels、scoreをデータ配列へ変換する。入力順のまま描画する。軸は0〜100、正方形の比率で表示する。

**表示設定** 通常表示では栄養素名とtooltipを表示する。`compact` ではそれらを隠し、幅と余白を縮める。長い一部の栄養素名は `formatPointLabel` で複数行にする。色はファイル内の `RADAR_CHART_COLORS` に保持する。

**関連・確認点** 通常の呼び出しは `SafeRadarChart` を経由する。スコアの計算は回答API、並び順は渡す側が決める。グラフ自体に通信処理はない。

<a id="file-34"></a>

### components/SafeRadarChart.tsx

チャートを動的に読み込む部品。[ソースを開く](../components/SafeRadarChart.tsx)

**入力・利用元** `ranking` と任意の `compact` を受け取り、結果画面と履歴詳細画面などで使うClient Component。

**処理** `next/dynamic` で `RadarChart` をimportし、`ssr: false` を指定してブラウザー側で読み込む。読み込み中は「チャートを読み込み中...」を表示する。

**分担** 入力をチャート本体へ渡す薄いラッパー。計算とデータ取得は呼び出し元にある。現実装のローディング表示と、描画中の例外処理は別で、専用のError Boundaryはこの部品に定義されていない。

<a id="file-35"></a>

### lib/auth/getAuthenticatedUser.ts

API共通のトークン検証。[ソースを開く](../lib/auth/getAuthenticatedUser.ts)

**入口・入力** 各診断APIが `getAuthenticatedUser(request)` を呼ぶ。サーバー側で動く。

**処理** Authorizationヘッダーから `Bearer ` をreplaceしtrimした値をトークンとして取り出す。`createClientForServer()` を呼び、`supabase.auth.getUser(token)` でユーザーを取得する。

**戻り値** 成功は `{ user, error: null }`、取得エラーやユーザー不在は `{ user: null, error: "UNAUTHORIZED" }`。HTTPレスポンスは各routeが作る。例外が投げられた場合は各routeのcatchへ進む。

**関連** 診断所有者、ゲストの閲覧可能範囲、進捗の照合は戻り値のuserを使って各APIで行う。ヘッダーの厳密な書式検査を独立して行う処理は現実装にない。

<a id="file-36"></a>

### lib/diagnosis/buildScoreDifference.ts

今回と前回のスコア差分を整形する関数。[ソースを開く](../lib/diagnosis/buildScoreDifference.ts)

**入力・戻り値** `currentScore: number`、`previousScore: number | null | undefined` を受け、`diff / hasPrevious / diffLabel` を返す純粋関数。結果APIと履歴詳細APIが使う。

**判定** 前回がnullまたはundefinedなら差分null・false・「前回データなし」。それ以外は今回−前回を計算し、正なら「+数値 改善」、負なら「負の数値 低下」、0なら「0 変化なし」を返す。

**確認点** 前回0点も比較対象になる。DB取得や前回診断の選定は各APIが担当する。この関数のラベル変更は結果・履歴詳細の両方に反映される。

<a id="file-37"></a>

### lib/diagnosis/recommendationConfig.ts

提案対象の閾値と件数。[ソースを開く](../lib/diagnosis/recommendationConfig.ts)

**定義** `RECOMMENDATION_SCORE_THRESHOLD = 50`、`MAX_RECOMMENDATION_NUTRIENTS = 3` をexportする。

**利用方法** 結果APIで、scoreが閾値より小さい栄養素を低スコア順に最大件数まで選ぶ。50点ちょうどは対象外になる。

**変更の影響** 提案対象となる栄養素数と選定条件に影響する。食品・料理ごとの件数上限や、スコアそのものの計算式はこの定数で制御していない。

<a id="file-38"></a>

### lib/supabase/client.ts

ブラウザー側で共有するSupabaseクライアント。[ソースを開く](../lib/supabase/client.ts)

**定義** `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` で `createClient` し、`supabase` をexportする。

**利用元** セッションフック、ログイン、登録、ゲスト開始・終了、通常ログアウト、開発用確認パネル。各部品が同じexportを参照する。

**設定・失敗時** 環境変数に非nullアサーションを付けているが、これは実行時の設定存在を検証するコードではない。独自のクライアントオプションや初期化エラー表示はこのファイルに定義されていない。実際の接続先は環境変数の設定に依存する。

<a id="file-39"></a>

### lib/supabase/server.ts

API側のSupabaseクライアント作成。[ソースを開く](../lib/supabase/server.ts)

**定義** `createClientForServer()` をexportする。呼び出しごとに公開URLとanonキーを使い `createClient` の結果を返す。

**利用元・処理** `getAuthenticatedUser` が生成したクライアントへトークンを渡し、Authのユーザー取得に利用する。APIのDB操作は別途Prisma経由で行う。

**確認点** 環境変数名はブラウザー用クライアントと共通。Cookieを受け渡す処理、service roleキーの使用、独自のクライアントオプションはこのファイルにない。APIが明示的に渡すBearerトークンを追うと認証の流れを理解できる。

<a id="file-40"></a>

### lib/prisma.ts

サーバー側のPrisma接続インスタンス。[ソースを開く](../lib/prisma.ts)

**定義** `globalThis` にあるPrismaClientを再利用し、なければ新規作成したものを `prisma` としてexportする。

**処理** `NODE_ENV !== "production"` のときにインスタンスをglobalThisへ保存する。開発時のモジュール再読込によるインスタンス増加を抑える構造になっている。

**関連** 各診断APIが利用する。DB接続先は `schema.prisma` の `DATABASE_URL`。接続・クエリエラーのHTTP変換は各APIのcatchが行う。seedはこのexportを使わず専用のPrismaClientを作る。

<a id="file-41"></a>

### prisma/migrations/0_init/migration.sql

初期DB構造を作るSQL。[ソースを開く](../prisma/migrations/0_init/migration.sql)

**役割** publicスキーマ、列挙型、User・Diagnosisなどのテーブル、主キー、一意インデックス、検索用インデックス、外部キーを定義する初期マイグレーション。

**実行内容** `CREATE TABLE` などで初期構造を作る。主な外部キーは削除時RESTRICT・更新時CASCADE、診断からProfileへの関連は削除時SET NULLになっている。質問や食品などのマスタ投入はseedが担当する。

**後続との関係** この初期SQLのUserには `currentGuestDiagnosisId` がなく、後続マイグレーションで追加される。現在の構造を追うには両方を読む。

**確認点** 実DBへの適用済み判定には、その環境のマイグレーション履歴の確認が必要。SQLファイルの存在だけで適用完了とは判断できない。

<a id="file-42"></a>

### prisma/migrations/20261026010000_add_current_guest_diagnosis_id/migration.sql

今回のゲスト診断IDを保存する列の追加。[ソースを開く](../prisma/migrations/20261026010000_add_current_guest_diagnosis_id/migration.sql)

**処理** `ALTER TABLE "User" ADD COLUMN "currentGuestDiagnosisId" TEXT;` を実行するマイグレーション。

**データの意味** nullableな列を追加する。既存行に診断IDを補完する更新SQLは含まれておらず、新しいゲスト診断の開始時に開始APIが値を設定する。

**関連・変更の影響** `schema.prisma` の同名フィールドと、開始APIの更新・結果APIの照合が対応する。以前からあるゲストの診断で参照先が未設定なら、現在の結果APIの一致条件を満たさない。

<a id="file-43"></a>

### prisma/migrations/migration_lock.toml

マイグレーションのDBプロバイダー情報。[ソースを開く](../prisma/migrations/migration_lock.toml)

**定義** `provider = "postgresql"` を記録するPrismaのマイグレーション管理ファイル。

**役割** このマイグレーション群が使うDBプロバイダーを示す。コメントで手動編集を避け、バージョン管理することが案内されている。

**関連** `schema.prisma` のdatasourceと対応する。接続URL、パスワード、各SQLの適用済み状態は格納していない。

<a id="file-44"></a>

### prisma/schema.prisma

DBモデルと制約の定義。[ソースを開く](../prisma/schema.prisma)

**設定** PostgreSQLを `DATABASE_URL` で接続し、`prisma-client-js` を生成するためのスキーマ。

| モデル | 主なデータと役割 |
|---|---|
| `User` | 認証ユーザーと合わせるID、所有診断、ゲストの今回の診断ID |
| `Profile` | `authUserId`、任意のプロフィール情報、診断への関連 |
| `Diagnosis` | 所有者、状態、現在ステップ、開始・完了・作成・更新日時、任意のプロフィール |
| `DiagnosisQuestion` | 質問文、一意な順番、対応栄養素 |
| `DiagnosisAnswer` | 診断ごとの質問回答と回答日時 |
| `Nutrient` | 栄養素名、単位、基準値、質問・提案・スコア等への関連 |
| `DiagnosisNutrientScore` | 診断・栄養素ごとの保存スコア |
| `NutrientMessage` | 原因種別ごとの文章。`CauseType` 列挙型を使用 |
| `NutrientRecommendation` | `FOOD / ACTION` の提案文と表示順 |
| `Ingredient` / `Recipe` | 食品・料理のマスタ |
| `IngredientNutrient` / `RecipeNutrient` / `RecipeIngredient` | 食品・栄養素・料理間の関連 |

**制約** 回答は診断IDと質問ID、スコアは診断IDと栄養素IDの組が一意。中間テーブルも対応IDの組が一意。提案文は栄養素ID・type・titleで一意。これらがAPIやseedのupsertのキーになる。

**実装上の読みどころ** `Diagnosis.status` はnullableな文字列で、APIが `IN_PROGRESS / COMPLETED` を使う。`currentGuestDiagnosisId` はnullableな文字列で、診断への外部キー関係は定義されていない。`Profile.authUserId` は一意な文字列で、Userとのrelationは定義されていない。結果APIは `NutrientRecommendation` を使用する。

**変更の影響** スキーマ変更時は対応するマイグレーション、Prisma Client、API、型、seedを照合する。接続先DBへの適用状況はこのファイルからは分からない。

<a id="file-45"></a>

### prisma/seed.ts

診断質問・栄養素・提案マスタを投入するスクリプト。[ソースを開く](../prisma/seed.ts)

**入口・入力** スクリプト内の固定配列を入力とし、専用のPrismaClientでDBへ書き込む。栄養素、質問、提案文、食品、料理、それぞれの関連を持つ。

**処理順序** `main()` で、栄養素 → 食品 → 料理 → 食品と栄養素 → 料理と食品 → 料理と栄養素 → 質問 → 提案文のupsertを配列トランザクションに渡す。IDや複合一意キーで既存項目を更新し、なければ作成する。

**登録・更新の規則** 質問の文章・順番・栄養素、食品や料理の名前、提案文の説明と順番などを更新する。提案文の照合キーは栄養素・type・titleの組。配列から削除した項目をDBから削除する処理はなく、タイトル変更時には旧項目が残り得る。

**終了処理** 完了時は投入件数をログ表示する。失敗時はエラーを出し `process.exitCode=1`、最後にDB接続を切断する。対象DBは実行時の接続設定で決まる。

**関連・データの扱い** 回答APIは質問と栄養素の対応を、結果APIは提案・食品・料理との対応を参照する。`dailyStandard` はマスタ値として保存されるが、現在の回答スコアの計算式は回答平均を使う。ここに保存された栄養関連の文言・数値の妥当性は、本書のコード読解では検証していない。

<a id="file-46"></a>

### types/diagnosisApi.ts

画面とAPIで共有する通信データの型。[ソースを開く](../types/diagnosisApi.ts)

**役割** 診断APIのリクエスト・レスポンスと、その中の各要素をTypeScriptで定義する。実行時処理は持たない。

| 型 | 主な用途 |
|---|---|
| `ApiErrorResponse` | `success: false` と 任意のmessage |
| `StartDiagnosisRequest` | 診断開始APIへ送るデータ |
| `StartDiagnosisResponse` | 診断開始成功時の `diagnosisId` |
| `DiagnosisStepResponse` | 質問、全質問数、最終問フラグ |
| `SaveDiagnosisAnswersRequest` | 回答保存APIへ送るデータ |
| `SaveDiagnosisAnswersResponse` | 回答保存成功時の`nextHref` |
| `ResultRankingItem` | 栄養素のスコア |
| `ResultDiffRankingItem` | 前回との差分と表示ラベル |
| `RecommendationType`、`ResultRecommendation` と各Item型 | 食品・行動提案、食品、料理 |
| `ResultComparison` | 比較可否 と 差分データ の組み合わせ |
| `DiagnosisResultResponse` | 診断結果API全体のレスポンス |
| `DiagnosisHistoryLowNutrient / DiagnosisHistoryItem / GetDiagnosisHistoryResponse` | 履歴一覧の低スコア栄養素と診断 |
| `DiagnosisHistoryDetailScore / DiagnosisHistoryDetailDifference / GetDiagnosisHistoryDetailResponse` | 詳細スコアと前回比較 |

**判別の規則** `success` で成功・失敗を判別する。`ResultComparison` は `canCompare: true` と差分配列、またはfalseとnullを組にする。JSON中の日時はstring、前回データの欠損はnullなどで表す。

**変更の影響** レスポンス形状を変えるときは、対応routeとページの双方を更新する。型アサーションだけでは受信JSONを実行時検証できないため、各APIと画面にある値の確認も読む。

## 変更時に照合する組み合わせ

| 変更する内容 | 一緒に確認するファイル・処理 |
|---|---|
| 質問や回答尺度 | seed、質問API、AnswerForm、回答APIの入力検証とスコア計算 |
| スコアの意味・比較表示 | 回答API、結果API、履歴詳細API、buildScoreDifference、RadarChart |
| 提案の条件・文章 | recommendationConfig、seed、結果API、結果ページ |
| ゲストの閲覧範囲 | 開始API、結果API、履歴API、schema、画面の案内 |
| セッション切替・ログアウト | useSupabaseSession、GuestExitPanel、AuthEntryGuard、マイページ、AuthCacheSync |
| APIのJSON形状 | 対応route、types/diagnosisApi.ts、呼び出し元ページ・フォーム |
| DB構造 | schema、migration、Prisma Client、該当API、seed |

コードを変更した際は、対応する解説節とこの表の関連先も照合する。実装を読んで確認できた内容と、実環境で検証した結果はそれぞれ根拠を残す。
