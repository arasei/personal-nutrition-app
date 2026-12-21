// web/types/diagnosisApi.ts

// 【全体の概要】
// # 画面 と API で共有する通信データの型。

// # 診断機能で使うAPI通信 の 以下のようなリクエスト/レスポンスの型をまとめるファイル
// - フロントからAPIへ送るbodyの型
// - APIからフロントへ返すJSONの型
// - 複数ファイルで共有するレスポンス型
// - 複数ファイルで共有するデータ1件分の型
// - APIエラーレスポンスの型





// 【役割】
// # 診断APIのリクエスト・レスポンス と その中の各要素をTypeScriptで定義する。
// # 実行時処理は持たない。

// # 現在の定義している API通信 の リクエスト・レスポンス 型
// | 型 | 主な用途 |
// |---|---|
// | `ApiErrorResponse` | `success: false` と任意のmessage |
// | `StartDiagnosisRequest / Response` | 空オブジェクト型の開始入力、成功時のdiagnosisId |
// | `DiagnosisStepResponse` | 質問、全質問数、最終問フラグ |
// | `SaveDiagnosisAnswersRequest / Response` | 回答の送信項目、成功時のnextHref |
// | `ResultRankingItem / ResultDiffRankingItem` | 栄養素のスコア、差分と表示ラベル |
// | `RecommendationType`、`ResultRecommendation` と各Item型 | 食品・行動提案、食品、料理 |
// | `ResultComparison / DiagnosisResultResponse` | 比較可否と結果全体 |
// | `DiagnosisHistoryLowNutrient / DiagnosisHistoryItem / GetDiagnosisHistoryResponse` | 履歴一覧の低スコア栄養素と診断 |
// | `DiagnosisHistoryDetailScore / DiagnosisHistoryDetailDifference / GetDiagnosisHistoryDetailResponse` | 詳細スコアと前回比較 |

// 【判別の規則】
// # `success` で成功・失敗を判別する。
// # `ResultComparison` は `canCompare: true` と 差分配列 or `false` と `null` を組にする。
// # JSON中の日時は`string`・前回データの欠損は`null`などで表す。

// 【変更の影響】
// # レスポンス形状を変えるときは、対応routeとページの双方を更新する。
// # 型アサーションだけでは受信JSONを実行時検証できないため、各APIと画面にある値の確認も読む。


// 【ポイント】
// # 「何を送るか」・「何が返るか」を決めている

// # フロント と サーバーでデータの型を共有する為

// # APIの通信で送るデータ・返すデータの型を定義する





// =============================================================================
// APIレスポンスの共通ルール
// =============================================================================

// ### このファイルで定義しているAPIレスポンスは、基本的に以下の形に揃える。
// # 成功時 : `success: true`
// - 必要なデータを必ず返す

// # 失敗時 : `success: false`
// - 画面に表示する `message` を返す

// # そのため、フロント側では `data.success` を確認して、
// - `success: true` の時だけ 成功時のデータを使う。
// - `success: false` の時は `message` を表示する

// 例.
// if (!data.success) {
//   setErrorMessage(data.message ?? "エラーが発生しました");
//   return;
// }

// # この形にすることで、フロント側 と API側で 「成功時に何が返るか」・「失敗時に何が返るか」 を完全に共有できる




// =============================================================================
// 共通エラーレスポンス
// =============================================================================


// # API通信 で エラーが起きたときに返すレスポンスの型を定義
// - `message?` : 画面に表示するメッセージ
// - API通信 が失敗した時は `success: false` を返す
// - 画面に出すメッセージは `message` に入る

export type ApiErrorResponse = {
  success: false;
  message?: string;
};










// =============================================================================
// 診断開始API
// POST /api/diagnosis/start
// =============================================================================


// =============================================================================
// 診断開始APIに送るリクエストbodyの型を定義
// =============================================================================

// # 診断開始API に 何のデータをどのように送るのか明確にするための型 を定義

// # 現状は開始API は body を使っていない

// # `Authorization header` の `token` だけでログインユーザーを確認するため

// # 診断開始APIのリクエストボディ型を 「キーを持たないオブジェクト」(空オブジェクト型)として定義

// # {} は OK

// 例.{ userId: "abc"}は禁止

export type StartDiagnosisRequest = Record<string, never>;



// =============================================================================
// 診断開始APIから返るレスポンスbodyの型を定義
// =============================================================================

// # 診断開始API から 何のデータがどのように返ってくるのか明確にするための型 を定義


// # `success: true` の時は `diagnosisId` が必ず返る
// # `success: false` の時は `ApiErrorResponse` として `message` が返る可能性がある

// # なぜ必要?
// - フロント側で `data.success`・`data.diagnosisId`・`data.message`
// を安全に使うためです。


// # 成功時 → diagnosisId が入る
// 例.
// {
//   success: true,
//   diagnosisId: "xxx",
// }
// # 失敗時 → message が入る
// 例.
// {
//   success: false,
//   message: "Unauthorized",
// }

export type StartDiagnosisResponse =
  | {
      success: true;
      diagnosisId: string;
    }
  | ApiErrorResponse;










// =============================================================================
// 診断ステップ取得API
// GET /api/diagnosis/step?diagnosisId=xxx&step=1
// =============================================================================


// =============================================================================
// 診断ステップ取得API から返ってくるJSONの型を定義
// =============================================================================

// # 診断ステップ取得API から 何のデータがどのように返ってくるのかを明確にするための型 を定義

// # `success`
// - API の処理が成功したかどうか

// # `diagnosisId`
// - 診断ID。

// # `question`
// - 現在表示する質問データ。

// # `id`
// - 質問ID。AnswerForm に渡して、回答保存に使用。

// # `questionText`
// - 質問文。

// # `order`
// - 質問の順番。

// # `total`
// - 全質問数。

// # `isLast`
// - 現在の質問が最後かどうか。


// # question・total・isLast が必ずあることが必須

export type DiagnosisStepResponse =
  | {
      success: true;
      diagnosisId: string;
      question: {
        id: string;
        questionText: string;
        order: number;
      };
      total: number;
      isLast: boolean;
    }
  | ApiErrorResponse;








// =============================================================================
// 回答保存API
// POST /api/diagnosis/answers
// =============================================================================


// =============================================================================
// 回答保存APIに送る リクエストbodyの型を定義
// =============================================================================

// # 回答保存API に 何のデータをどのように送るのか明確にするための型 を定義

// # なぜ必要?
// - フロント側 と サーバー側 で扱うデータの型 を共通化するため

// # `answers: []` ではなく、単体にする。
// - 今の画面は、1ページに1問ずつ表示、回答する形式。なので、APIもまずは単体回答にする

// # 流れ
// 1問表示
// ↓
// 1回答送信
// ↓
// 次の質問へ

export type SaveDiagnosisAnswersRequest = {
  diagnosisId: string;
  questionId: string;
  value: number;
  order: number;
};


// =============================================================================
// 回答保存APIから返すレスポンスbodyの型
// =============================================================================

// # 回答保存API から 何のデータがどのように返ってくるのかを明確にするための型 を定義

// # 回答成功時(回答保存完了) は 必ず次の遷移先が必要
// - 回答成功時は `nextHref` が必須
// - Step1回答後 → Step2へ
// - Step10回答後 → 結果ページへ

// # なぜ必要?
// - 成功 / 失敗のレスポンスの型 を フロント側 と サーバー側 で共通化するため


// # `nextHref: string;`
// - 何している？
// 保存後に遷移するURLを表している
// - なぜ必要？
// API方式では、Server Actionのように redirect()しない
// APIが
// 例.
// {
//   success: true,
//   nextHref: "/diagnosis/step/2?diagnosisId=xxx"
// }
// を返し、フロント側の AnswerForm.tsxがrouter.push(nextHref)する

// - 成功時 → nextHrefを返す
// - 失敗時 → messageを返す

export type SaveDiagnosisAnswersResponse =
  | {
      success: true;
      nextHref: string;
    }
  | ApiErrorResponse;








// =============================================================================
// 診断結果取得API
// GET /api/diagnosis/[diagnosisId]/result
// =============================================================================


// =============================================================================
// 診断結果 の ランキング1件分 の型を定義
// =============================================================================

// ### 診断結果取得API から ランキング1件分のデータ がどのように返ってくるのかを明確にするための型 を定義

// # `nutrientId`
// - 栄養素ID。Reactのkeyや前回比較に使う

// # `nutrient`
// - 画面に表示する栄養素名

// # `score`
// - 保存済みの0~100の栄養素充足スコア(高いほど不足傾向が低く、低いほど不足傾向が高い)


export type ResultRankingItem = {
  nutrientId: string;
  nutrient: string;
  score: number;
};


// =============================================================================
// 前回との差分付きランキングの1件分の型を定義
// =============================================================================

// ### 診断結果取得API から 前回との差分付きランキングの1件分データ がどのように返ってくるのかを明確にするための型 を定義

// # `nutrientId`
// - 栄養素ID

// # `nutrient`
// - 栄養素名

// # `score`
// - 今回の 0~100点 の栄養素充足傾向スコア

// # `diff`
// - 今回score - 前回score を計算し、出した差分の値(前回score と 今回score の差分)。前回データがなければ null。


// # 初回診断では前回データ(diff)が無いため `null` になる可能性があるため、`null` も可能にする


// # `diffLabel` : 以下のいずれかを表示するための文字列
// - 「+50 改善」
// - 「-50 低下」
// - 「0 変化なし」
// - 「前回データなし」

export type ResultDiffRankingItem = {
  nutrientId: string;
  nutrient: string;
  score: number;
  diff: number | null;
  hasPrevious: boolean;
  diffLabel: string;
};


// =============================================================================
// 提案の種類を表す型を定義
// =============================================================================

// ### 診断結果取得API から 提案の種類を表すデータ がどのように返ってくるのかを明確にするための型 を定義

// # FOOD : 食品提案
// # ACTION : 行動提案

// # DB には、`FOOD` や `ACTION` が保存されているので、"type: RecommendationType" とすることで
// TypeScript が チェックして FOOD と ACTION 以外は 禁止とすることができる。

// # 将来的に RECIPE などを追加する場合、この型へ追加することで対応可能

export type RecommendationType =
  | "FOOD"
  | "ACTION";


// =============================================================================
// 提案文章1件分の型を定義
// =============================================================================

// ### 診断結果取得API から 診断結果に表示する提案文章(食品・行動)1件分のデータ がどのように返ってくるのかを明確にするための型 を定義

// # `id`
// - 提案ID

// # `type`
// - FOOD または ACTION

// # title
// - 提案タイトル

// # `description`
// - 提案内容

// # `sortOrder`
// - 表示順


// # 以下のような、提案1件 を表している型 として返ってくる。
// 例.
// id・type
// 食品
// ↓
// title
// レバーを取り入れましょう
// ↓
// description
// 鉄分を効率よく補えます

export type ResultRecommendationItem = {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  sortOrder: number;
};



// =============================================================================
// 食品1件分のデータの型を定義
// =============================================================================

// ### 診断結果取得API から 診断結果に表示する具体的な食品1件分のデータ がどのように返ってくるのかを明確にするための型 を 定義


// # `id`
// - DB上の食品のID

// # `name`
// - 画面に表示する食品名


// 例.
// {
//   id: "ingredient_chicken_breast",
//   name: "鶏むね肉",
// }


export type ResultIngredientItem = {
  id: string;
  name: string;
};



// =============================================================================
// 料理1件分のデータの型を定義
// =============================================================================
// ### 診断結果取得API から 診断結果に表示する具体的な料理1件分のデータ がどのように返ってくるのかを明確にするための型 を 定義

// # `id`
// - DB上の料理ID

// # `name`
// - 画面に表示する料理名


// 例.
// {
//   id: "recipe_oyakodon",
//   name: "親子丼",
// };


export type ResultRecipeItem = {
  id: string;
  name: string;
};


// =============================================================================
// 栄養素ごとの提案データの型を定義
// =============================================================================


// ### 診断結果取得API から 診断結果に表示する各栄養素の提案データ がどのように返ってくるのかを明確にするための型 を 定義


// # `nutrientId`
// - 栄養素ID

// # `nutrient`
// - 栄養素名

// # `score`
// - 今回のスコア

// # `foodItems`
// - この栄養素に対する食品提案文章一覧

// # `actionItems`
// - この栄養素に対する行動提案文章一覧

// # `ingredients`
// - この栄養素に対する具体的な食品一覧

// # `recipes`
// - この栄養素に対する具体的な料理一覧


// # `[]` : 複数件入る配列とすることで、将来的に複数件の提案を返すことが可能

// # 任意項目(`?`)にはしない
// - 関連データが無くても、必ず空配列を返す

// # 以下のような 栄養素ごとの提案 を表している型
// 例.

// nutrientId・nutrient・score
// タンパク質・score: 49
// ↓
// foodItems: ResultRecommendationItem[]
// 食品の提案文章: 肉・魚・卵を取り入れる
// ↓
// foodItems: ResultRecommendationItem[]
// 食品の提案文章: 大豆製品を活用する
// ↓
// actionItems: ResultRecommendationItem[]
// 行動の提案文章: 毎食たんぱく質を意識する
// ↓
// ingredients: ResultIngredientItem[];
// 食品: 鶏むね肉
// ↓
// recipes: ResultRecipeItem[];
// 料理: 親子丼


export type ResultRecommendation = {
  nutrientId: string;
  nutrient: string;
  score: number;

  // # 食品についての提案文章の配列
  foodItems: ResultRecommendationItem[];

  // # 行動についての提案文章の配列
  actionItems: ResultRecommendationItem[];

  // # 具体的な食品の配列
  ingredients: ResultIngredientItem[];

  // # 具体的な料理の配列
  recipes: ResultRecipeItem[];
};


// =============================================================================
// 比較機能の利用可否 の型 を定義
// =============================================================================


// ### 診断結果取得API から 診断結果に表示する比較機能の利用可否データ がどのように返ってくるのかを明確にするための型 を 定義

// # canCompare(比較権限) を
// 通常ユーザー の場合、true とし 比較機能を使用可能にする
// ゲスト の場合、false とし 比較機能を無効とする
export type ResultComparison =
  | {
      canCompare: true;
      diffRanking: ResultDiffRankingItem[];
    }
  | {
      canCompare: false;
      diffRanking: null;
    };


// =============================================================================
// 診断結果取得APIから返ってくるレスポンスの型(全体レスポンスの型)を定義
// =============================================================================

// ### 診断結果取得API から 何のデータがどのように返ってくるのかを明確にするための型 を定義


// # 診断結果APIの成功時に返されるデータの型。
// - ranking ： 栄養素のスコアランキング。
// - recommendations ： 栄養素に対する提案情報。
// - canCompare ： 前回との比較が可能かどうか。
// - diffRanking ： 前回との差分に関するランキング情報。

// # ResultComparisonは比較に関するデータの形を定義するTypeScriptの型の名前。
// - JSONにResultComparisonという項目が自動的に追加されるわけではない。



// # 成功時は `success: true`・`ranking`・`recommendations`・`ResultComparison`(canCompare・diffRanking) を返す
// - 通常ユーザー の場合、`diffRanking` に 配列 がある状態
// - ゲスト の場合、`diffRanking` に `null` がある状態

// # 失敗時は `success: false` と `message` を返す

// # `ranking` と `recommendations` は ゲスト・通常ユーザー共通

// # 比較情報は `ResultComparison` で区別する


// # `ranking: ResultRankingItem[];`
// - 何をしている？
// 通常ランキングの配列

// - なぜ必要？
// 結果ページで、栄養素ごとのスコアランキングを表示するため


// # `diffRanking: ResultDiffRankingItem[];`
// - 何をしている？
// 前回との差分付きランキングの配列

// - なぜ必要？
// 履歴比較や改善・悪化の表示のため


// # `recommendations: ResultRecommendation[];`
// - 何をしている？
// 提案対象となった栄養素ごとの提案一覧の配列

// - なぜ必要？
// 結果画面で不足傾向の栄養素に対して、食品行動などの提案を表示するため


export type DiagnosisResultResponse =
  | ({
      success: true;
      ranking: ResultRankingItem[];
      recommendations: ResultRecommendation[];
    } & ResultComparison)
  | ApiErrorResponse;







// =============================================================================
// 診断履歴一覧取得API
// GET /api/diagnosis/history
// =============================================================================

// =============================================================================
// 上位栄養素1件分の型
// =============================================================================

// ### 診断履歴一覧取得API から 履歴一覧で表示する上位栄養素1件分のデータ が どのように返ってくるのかを明確にするための型 を定義

// # `nutrientId`
// - 栄養素ID

// # `nutrientName`
// - 画面に表示する栄養素名

// # `score`
// - 診断で保存された栄養素スコア

export type DiagnosisHistoryLowNutrient = {
  nutrientId: string;
  nutrientName: string;
  score: number;
};


// =============================================================================
// 診断履歴1件分の型
// =============================================================================

// ### 診断履歴一覧取得API から 履歴一覧で表示する診断履歴1件分のデータ が どのように返ってくるのかを明確にするための型 を定義

// # `id`
// - 診断ID。/history/[id] へのリンクに使う

// # `createdAt`
// - 診断作成日。APIのJSONレスポンスでは文字列として扱う

// # `lowNutrients`
// - 不足順の上位3栄養素の配列(score を低い順に並べた栄養素(不足度が高い順))


// # Prisma側では `createdAt` は Date 型です。
// しかし、APIで NextResponse.json() に入れてブラウザへ返すと、
// JSONとして送られるため、日付は文字列として扱う必要があるため、string型にしている

export type DiagnosisHistoryItem = {
  id: string;
  createdAt: string;
  lowNutrients: DiagnosisHistoryLowNutrient[];
};



// =============================================================================
// 診断履歴一覧APIから返ってくるレスポンスの型(全体レスポンスの型)を定義
// =============================================================================

// ### 診断履歴一覧API から 何のデータがどのように返ってくるのかを明確にするための型 を定義

// # `histories`
// - 診断履歴の配列


// # 履歴一覧取得に成功したら `histories` が必ず配列で返る

// # 履歴が0件でも [] として返る

// # 成功時 → `histories` が必ずある
// # 失敗時 → `message` が使える

export type GetDiagnosisHistoryResponse =
  | {
      success: true;
      histories: DiagnosisHistoryItem[];
    }
  | ApiErrorResponse;








// =============================================================================
// 診断履歴詳細取得API
// GET /api/diagnosis/history/[id]
// =============================================================================


// =============================================================================
// 栄養素スコア1件分の型
// =============================================================================

// ### 診断履歴詳細取得API から 履歴詳細で表示する栄養素スコア1件分のデータ が どのように返ってくるのかを明確にするための型 を定義

// # `nutrient`
// - 画面に表示する栄養素名

// # `nutrientId`
// - 栄養素ID。前回との差分比較やkeyに使う

// # `score`
// - 診断で保存された栄養素スコア


export type DiagnosisHistoryDetailScore = {
  nutrient: string;
  nutrientId: string;
  score: number;
};

// =============================================================================
// 前回との差分1件分の型
// =============================================================================

// ### 診断履歴詳細取得API から 履歴詳細で表示する前回との差分1件分のデータ が どのように返ってくるのかを明確にするための型 を定義

// # `current`
// - 今回スコア

// # `previous`
// - 前回のスコア。前回データがない場合は null

// # `diff`
// - 今回 - 前回 の差分。前回データが無い場合は null

// # `hasPrevious`
// - 前回データがあるかどうか

// # `diffLabel`
// - 画面表示用の文言


// # previous と diff に null を許可しているのは、初回診断では前回データが無いから

export type DiagnosisHistoryDetailDifference = {
  nutrient: string;
  nutrientId: string;
  current: number;
  previous: number | null;
  diff: number | null;
  hasPrevious: boolean;
  diffLabel: string; 
};

// =============================================================================
// 診断履歴詳細API から 返ってくるレスポンスの型(全体レスポンスの型)を定義
// =============================================================================

// ### 診断履歴詳細取得API から 何のデータ が どのように返ってくるのかを明確にするための型 を定義

// # `createdAt`
// - createdAt は APIレスポンスでは文字列として扱う

// # `nutrientScores`
// - 全栄養素スコア一覧

// # `topNutrients`
// - スコアが高い上位栄養素3件

// # `lowNutrients`
// - スコアが低い上位栄養素3件

// # `differences`
// - 前回との差分一覧


// # 成功時 は 詳細データが必ずある
// # 失敗時 は `message` が使える

export type GetDiagnosisHistoryDetailResponse =
  | {
      success: true;
      id: string;
      createdAt: string;
      nutrientScores: DiagnosisHistoryDetailScore[];
      topNutrients: DiagnosisHistoryDetailScore[];
      lowNutrients: DiagnosisHistoryDetailScore[];
      differences: DiagnosisHistoryDetailDifference[];
    }
  | ApiErrorResponse;
