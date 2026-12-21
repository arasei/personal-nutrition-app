// web/lib/diagnosis/buildScoreDifference.ts

// 【全体の概要】

// # 今回score と 前回score の 差分計算用 共通関数
// - 今回score と 前回score の 差分 を 計算・判定・整形する
// - 今回score と 前回score を受け取り、前回との差分・前回データ の有無・画面表示用ラベル を まとめて返す共通関数




// 【役割】

// # 入力・戻り値
// - `currentScore: number`・`previousScore: number | null | undefined` を受け、`diff / hasPrevious / diffLabel` を返す純粋関数。
// - 結果API と 履歴詳細API が使うコンポーネント。

// # 判定
// - 前回score が `null` or `undefined`なら差分 null・false・「前回データなし」。
// - それ以外は `今回−前回` を計算し、正なら「+数値 改善」・負なら「負の数値 低下」・0なら「0 変化なし」を返す。

// # 確認点
// - 前回0点も比較対象になる。
// - DB取得・前回診断の選定 は 各APIが担当する。
// - この関数のラベル変更は結果・履歴詳細の両方に反映される。



// 【ポイント】

// # 今回 と 前回 の栄養素スコアを比較する共通関数
// 入力 :
// - 今回のスコア
// - 前回のスコア

// 戻り値 :
// - diff : 今回score と 前回score の差分
// - hasPrevious : 前回のscore が 存在するか
// - diffLabel : 比較結果 を 表示するための文字列

// # 前回score が 0点である場合・前回score が存在しない場合 は区別する。

// # 各API で `web/lib/diagnosis/buildScoreDifference.ts` を呼び出し、判定・整形 を行い、
// `diffLabel` を返すコンポーネント。

// # フロント側では表示するだけ


// 【全体の流れ】

// 今回score / 前回score
//         ↓
// web/lib/diagnosis/buildScoreDifference.ts
// buildScoreDifference()
//         ↓
// {
//   diff,
//   hasPrevious,
//   diffLabel
// }

// 以下を判定
// - diff = +50 / -50 / 0
// - hasPrevious = true / false
// - diffLabel = 改善・低下 など
//         ↓
//. ────────
// ↓               ↓
// 結果API         履歴詳細API
// ↓               ↓
// 結果ページ      履歴詳細ページ




// # この関数が返すデータの型 を定義
export type ScoreDifference = {
  diff: number | null;
  hasPrevious: boolean;
  diffLabel: string; 
};


// ### 今回score と 前回score から差分情報を作る共通関数

// # currentScore :今回score
// # previousScore : 前回score

// # 前回score の 取得方法がAPIごとに違いがあるため `number` or `null` or `undefined` を可能にしている。

// # 診断結果API(`web/app/api/diagnosis/[diagnosisId]/result/route.ts`) では、
// `const previousScore = previousScoreMap[item.nutrientId];` の 処理により
// 前回score が 存在しない場合は、結果が `undefined` になる

// # 履歴詳細API(web/app/api/diagnosis/history/[diagnosisId]/route.ts) では、
// `const previousScore = previous?.score;` の 処理により
// 前回score が 存在しない場合は、`undefined` になる
export function buildScoreDifference(
  currentScore: number,
  previousScore: number | null | undefined
): ScoreDifference {
  // # 前回score が `null` or `undefined` の場合 比較できる前回データがなし(前回の点数が存在しない) として扱う
  // # ただし、`previousScore = 0`(前回score が 0点) の場合、 `前回データあり` として扱う
  // - `0 === null → false`・`0 === undefined → false` という判定により、`previousScore = 0`(前回score が 0点) の場合、 `前回データあり` として扱うのを可能にしている。
  if (previousScore === null || previousScore === undefined) {
    return {
      diff: null,
      hasPrevious: false,
      diffLabel: "前回データなし",
    };
  }

  // # `今回score - 前回score` を行い、差分を計算
  // - 前回score(`score`) がある場合だけ、計算し差分を出す。
  // - 初回診断の場合、`今回score(`score`) と 前回データなし` と表示し、差分は表示しない(`null`を返す)
  // - 前回score が `null` or `undefined` の場合は、`if (previousScore === null || previousScore === undefined) {...}` で return している。
  // そのため、ここまで来た時点で `previousScore` は `number` として扱える状態である。
  // 前回score が 0点の場合(`previousScore = 0`) でも差分計算を行う対象として扱えるので、
  // 前回score と 今回score が 0点の栄養素に対して「前回データなし」と誤判定せず、「前回 0 変化なし」と差分を正しく計算し、表示できるようにする。
  const diff = currentScore - previousScore;



  // ### 差分の内容ごとの表示文の条件分岐
  // # `diff !== null` の場合の表示文の条件分岐
  // - 今回スコア - 前回スコア = 差分(diff)
  // 例.
  // - `diff > 0` の場合 = 点数が上がっている → 「+〇〇 改善」と表示する
  // score は高いほど満たせている扱いのため、 `diff > 0` を改善として表示する
  // - `diff < 0` の場合  = 点数が下がっている → 「-〇〇 低下」と表示する
  // score が低いほど不足しやすい傾向という扱いのため、 `diff < 0` を低下として表示する
  // - `diff === 0` の場合 = 前回と今回のスコアが同じ値 → 「0 変化なし」と表示する
  // score が同じ場合は変化なしとして表示する
  // `diff = 0` は、null 扱いではないので、「0 変化なし」と表示できる。
  // - `diff === null` の場合 = 前回データが存在しない or 初回診断 → 「前回データなし」と表示する
  // score が存在しない(前回データが存在しない・初回診断) の場合、前回データなし と表示する




  // # score が 上がった場合
  if (diff > 0) {
    return {
      diff,
      hasPrevious: true,
      diffLabel: `+${diff} 改善`,
    };
  }

  // # score が 下がった場合
  if (diff < 0) {
    return {
      diff,
      hasPrevious: true,
      diffLabel: `${diff} 低下`,
    };
  }

  // # score に 変化がなかった場合
  // - 前回の score が存在しており、今回の score との差分計算を行なった結果(diff)、が
  // 0の場合は「0 変化なし」と表示する。
  return {
    diff: 0,
    hasPrevious: true,
    diffLabel: `0 変化なし`,
  };
}
