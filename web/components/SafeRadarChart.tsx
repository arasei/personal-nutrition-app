// web/components/SafeRadarChart.tsx

// 【全体の概要】
// # チャートを動的に読み込むための中継コンポーネント
// - `SafeRadarChart` を経由することで、ブラウザで動いた後だけRadarChart.tsxを描画するために必要な部品



// 【役割】

// # 入力・利用元
// - `ranking` と任意の `compact` を受け取り、結果画面 と 履歴詳細画面 などで使うClient Component。

// # 処理
// - `next/dynamic` で `RadarChart` をimportし、`ssr: false` を指定してブラウザー側で読み込む。
// - 読み込み中は「チャートを読み込み中...」を表示する。

// # 分担
// - 入力をチャート本体へ渡す薄いラッパー。
// - 計算とデータ取得は呼び出し元にある。
// - 現実装のローディング表示と、描画中の例外処理は別で、専用のError Boundaryはこの部品に定義されていない。




// 【流れ】

// `result/page.tsx`
//   ↓
// `<SafeRadarChart ranking={data.ranking} />`
// data.ranking を渡す
//   ↓
// `SafeRadarChart`
//   ↓
// dynamic import で RadarChart をブラウザ側だけ読み込む
//   ↓
// `ranking.map(item => item.nutrient)`
// `ranking.map(item => item.score)`
//   ↓
// 読み込み中は「チャートを読み込み中...」
//   ↓
// 読み込み完了
//   ↓
// `RadarChart` 表示
//   ↓
// `Chart.js`用データに変換
//   ↓
// `Chart.js` でレーダーチャート描画



"use client";

// # `ranking` の 1件分の型を共通型(`web/types/diagnosisApi`)から読み込む
import type { ResultRankingItem } from "@/types/diagnosisApi";
import dynamic from "next/dynamic";


// # 実際にチャートを描画する `RadarChart` をブラウザ側だけで読み込む
const RadarChart = dynamic(() => import("./RadarChart"), {
  ssr: false,
  loading: () => <p>チャートを読み込み中...</p>
});

// # `ranking` を 受け取るための `Props`の型 を定義
// - `nutrientId`・`nutrient`・`score` を持つ `ranking` を安全に受け取り、使えるようにするため
// - `result/page.tsx` から渡される `data.ranking` と型を揃える必要がある。
type Props = {
  ranking: ResultRankingItem[];
  compact?: boolean;
};


// # `SafeRadarChart` が `ranking` を `props` として受け取る。
// - `props` に 型をつけるため
// - `ResultRankingItem[]` は `ResultRankingItem`(ランキング1件分のデータが複数入っている) の配列
export default function SafeRadarChart({ ranking, compact = false, }: Props) {

  // # 最後に`RadarChart` に `ranking` と `compact` を渡して表示しています
  // - `SafeRadarChart` は 中継役だから
  // - `RadarChart`側も `ranking` と `compact` を受け取れる形になっている必要がある
  return (
    <RadarChart
      ranking={ranking}
      compact={compact}
    />
  );
}
