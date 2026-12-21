// web/lib/diagnosis/recommendationConfig.ts


// 【全体の概要】
// # 提案対象の 境界値(score の上限) と 最大件数


// 【役割】
// # 定義
// - `RECOMMENDATION_SCORE_THRESHOLD = 50`、`MAX_RECOMMENDATION_NUTRIENTS = 3` をexportする。

// # 利用方法
// - 結果APIで、scoreが 境界値(上限)より小さい栄養素を低スコア順に最大件数まで選ぶ。
// - 50点ちょうどは対象外になる。

// # 変更の影響
// - 提案対象となる栄養素数 と 選定条件に影響する。
// - 食品・料理ごとの件数上限や、スコアそのものの計算式はこの定数で制御していない。




// 【ポイント】
// # ranking がすでにscore昇順でも、提案対象を作る処理側でも不足順を保ったまま提案対象を選び、処理単体の意味が分かりやすくする。

// # 境界値(上限) を API側で管理・判定する設計。

// # フロント側は提案が来たら表示だけを行う。


// 【このファイル内の流れ】
// 全栄養素
// ↓
// 50点未満だけに絞る
// ↓
// scoreが低い順に並べる
// ↓
// 最大3件に絞る



// 【使用例】
// const recommendationTargets = [...ranking]
//   .filter(
//     (item) => item.score < RECOMMENDATION_SCORE_THRESHOLD
//   )
//   .sort((a, b) => a.score - b.score)
//   .slice(0, MAX_RECOMMENDATION_NUTRIENTS);



// # 食品・行動提案の対象にするスコア の 境界値(上限)
// - 50点は含めず、50点未満を対象にする(49~0)
export const RECOMMENDATION_SCORE_THRESHOLD = 50;

// # 1回の診断結果で提案する栄養素の最大件数
export const MAX_RECOMMENDATION_NUTRIENTS = 3;
