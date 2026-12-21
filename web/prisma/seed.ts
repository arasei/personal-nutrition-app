// web/prisma/seed.ts



// 【全体の概要】
// # 診断質問・栄養素・提案マスタを投入するスクリプトファイル
// - 箱の中身を用意する。
// - 指定した DB の設計図・完成図 を書いている


// 【役割】
// # 入口・入力
// スクリプト内の固定配列を入力とし、専用のPrismaClientでDBへ書き込む。
// 栄養素、質問、提案文、食品、料理、それぞれの関連を持つ。

// # 処理順序
// - `main()` で、栄養素 → 食品 → 料理 → 食品と栄養素 → 料理と食品 → 料理と栄養素 → 質問 → 提案文のupsertを配列トランザクションに渡す。
// - IDや複合一意キーで既存項目を更新し、なければ作成する。

// # 登録・更新の規則
// - 質問の文章・順番・栄養素、食品や料理の名前、提案文の説明と順番などを更新する。
// - 提案文の照合キーは栄養素・type・titleの組。
// - 配列から削除した項目をDBから削除する処理はなく、タイトル変更時には旧項目が残り得る。

// # 終了処理
// - 完了時は投入件数をログ表示する。
// - 失敗時はエラーを出し `process.exitCode=1`、最後にDB接続を切断する。
// - 対象DBは実行時の接続設定で決まる。

// # 関連・データの扱い
// - 回答APIは質問と栄養素の対応を、結果APIは提案・食品・料理との対応を参照する。
// - `dailyStandard` はマスタ値として保存されるが、現在の回答スコアの計算式は回答平均を使う。
// - ここに保存された栄養関連の文言・数値の妥当性は、本書のコード読解では検証していない。



// 【現在、seed で扱う DB の設計・完成図 の内容】
// # Nutrient
// # DiagnosisQuestion
// # NutrientRecommendation
// # Ingredient
// # IngredientNutrient
// # Recipe
// # RecipeIngredient


// 【ポイント】
// # seedは、このDBはこういう状態であるべきという完成図の役割

// # アプリで使用し、動かすために必要な 初期データ・固定マスターデータ を DBへ登録・更新するファイル

// # seed は何度実行しても壊れない構成にする


// # schema.prisma ： DBに保存するデータの構造や関連を定義する。
// # seed.ts ： 定義された構造に対して、栄養素・診断質問・提案などのデータを登録する。


// 【upsert について】
// # where
// - 対象のデータを特定する。

// # update
// - 対象データが存在する場合の更新内容を指定する。

// # create
// - 対象データが存在しない場合の登録内容を指定する。

// # `update: {}` の場合
// - 既存データに対する更新項目を指定していない。

// # `update: {...}` の場合
// - 指定した項目を既存データに反映する。
// - upsert で既存レコードが見つかると、update に指定した項目が更新される流れ
// # update: {...} では seed内容の変更が DB に反映されない

// # upsert が内部で以下を行なう
// where条件で検索
// ↓
// 既存レコードがある？
// ├─ Yes → update
// └─ No  → create

// # 空配列でも型は明示する必要がある
// # Prismaのリレーションフィールド名はcamelCaseが適している


// 【このファイル内の流れ】
// seed.ts
//   │
//   ├─ nutrients[]
//   │      ↓
//   │   Nutrient
//   │
//   │
//   ├─ ingredient[]
//   │      ↓
//   │   Ingredient
//   │
//   │
//   ├─ recipe[]
//   │      ↓
//   │   Recipe
//   │
//   │
//   ├─ ingredientNutrient[]
//   │      ↓
//   │   IngredientNutrient
//   │
//   │
//   ├─ recipeIngredient[]
//   │      ↓
//   │   RecipeIngredient
//   │
//   │
//   ├─ diagnosisQuestions[]
//   │      ↓
//   │   DiagnosisQuestion
//   │
//   │
//   └─ nutrientRecommendations[]
//          ↓
//       NutrientRecommendation


// すべてtransaction内で実行
//          ↓
// 全部成功 → 保存
// 1件失敗 → 全体を取り消す



// 栄養素マスター(Nutrient)を登録
// ↓
// 栄養素に紐づく質問(DiagnosisQuestion)を登録
// ↓
// 栄養素に紐づく食品・行動提案(NutrientRecommendation)を登録
// ↓
// seed 実行
// ↓
// DBに栄養素がある？
// ├─ ある → 最新内容へ更新
// └─ ない → 新しく作成
// ↓
// DBに質問がある？
// ├─ ある → 最新内容へ更新
// └─ ない → 新しく作成
// ↓
// DBに提案がある？
// ├─ ある → 説明・順番を更新
// └─ ない → 新しく作成
// ↓
// seed完了






// # PrismaでDBを操作するためのクラスを読み込む
import {
  PrismaClient,
  RecommendationType,
} from "@prisma/client";


// # DB操作するための入り口のオブジェクト作成
const prisma = new PrismaClient();


// =====================================================================================================================
// 【栄養素マスター】
// # 1件の栄養素に対して、名前と単位と目安量 を登録
// - 1件の栄養素ID(nutrients.id) に対して 名前(name)と単位(unit)と目安量(dailyStandard) を紐付け

// # seed を実行すると、この配列の内容を DB に登録する

// # unit は 単位

// # dailyStandard は目安値



// ### 栄養素のデータ を追加
const nutrients = [
  {
    id:"protein",
    name: "タンパク質",
    unit: "g",
    dailyStandard:60
  },
  {
    id:"fiber",
    name: "食物繊維",
    unit: "g",
    dailyStandard:20
  },
  {
    id:"iron",
    name: "鉄",
    unit: "mg",
    dailyStandard:7
  },
  {
    id:"vitaminC",
    name: "ビタミンC",
    unit: "mg",
    dailyStandard:100
  },
  {
    id:"vitaminD",
    name: "ビタミンD",
    unit: "μg",
    dailyStandard:8
  },
  {
    id:"vitaminB",
    name: "ビタミンB群",
    unit: "mg",
    dailyStandard:1
  },
  {
    id:"omega3",
    name: "オメガ3脂肪酸",
    unit: "g",
    dailyStandard:2
  },
  {
    id:"water",
    name: "水分",
    unit: "ml",
    dailyStandard:2000
  },
];


// =====================================================================================================================
// 【診断質問マスター】
// # 1件の質問ごとに 栄養素 と表示順 を 紐付け
// - 1件の質問ID(diagnosisQuestions.id)に対して 栄養素ID(nutrientId)1件 と 表示順(order) を紐付けている


// # 診断画面に表示する固定質問を定義

// # DBロジックとデータを分離、後から質問を足すだけの仕様

// # order: 質問の順番であり識別するための値ではない、表示順

// # 外部キーは不変である必要がある。

// # diagnosisQuestionsに外部キーとしてidを作成。



// ### 診断質問 のデータを追加
const diagnosisQuestions = [
  {
    id: "question_1",
    order: 1,
    nutrientId: "protein",
    questionText: "朝食を食べない日が多い",
  },
  {
    id: "question_2",
    order: 2,
    nutrientId: "fiber",
    questionText: "1日に野菜を2回以上食べることが少ない",
  },
  {
    id: "question_3",
    order: 3,
    nutrientId: "vitaminB",
    questionText: "外食やコンビニの食事が多い",
  },
  {
    id: "question_4",
    order: 4,
    nutrientId: "omega3",
    questionText: "魚を食べるのは週1回以下である",
  },
  {
    id: "question_5",
    order: 5, 
    nutrientId: "protein",
    questionText: "肉・魚・卵・大豆製品を意識して食べていない"
  },
  {
    id: "question_6",
    order: 6,
    nutrientId: "vitaminC",
    questionText: "果物をほとんど食べない"
  },
  {
    id: "question_7",
    order: 7,
    nutrientId: "fiber",
    questionText: "間食はお菓子や菓子パンに偏りがち",
  },
  {
    id: "question_8",
    order: 8,
    nutrientId: "water",
    questionText: "水分補給は甘い飲み物やカフェイン飲料が多い",
  },
  {
    id: "question_9",
    order: 9,
    nutrientId: "vitaminD",
    questionText: "日中ほとんど外に出ない日が多い",
  },
  {
    id: "question_10",
    order: 10,
    nutrientId: "iron",
    questionText: "食事の時間が不規則になりがち",
  }
];



// =====================================================================================================================
// 【食品・行動提案 × 栄養素 マスター】
// # 不足表示する栄養素ごとに、食品提案 と 行動提案 を紐付け
// - 不足表示する栄養素(nutrientRecommendations.nutrientId)1件に対して、
// 食品提案2つ(type FOOD)・行動提案1つ(type ACTION) と 見出し(title) と 補足情報(description) と 順番(sortOrder) を紐付け

// # score が 49点以下の栄養素のみ提案する

// # 最大3栄養素表示

// # 医療診断のような断定はしない

// # 「食生活を見直すヒント」を表示する

// # 現在の合計件数
// - 栄養素8件
// - 質問10件
// - 提案24件


// # nutrientId
// - どの栄養素に対する提案なのかを指定する
// - 各8栄養素
// - Nutrient.id と一致する値であることが必須

// # type
// - 食品提案 or 行動提案 なのかを指定する
// - FOOD / ACTION (食品提案 と 行動提案) の2つ存在する
// - 生成済みの enum を使用することで入力ミスを防ぐ

// # title
// - 結果画面で一目で意味がわかる短い見出し
// - 何をすると良いかを伝える

// # description
// - title だけでは説明できない補足情報
// - どのように取り入れると良いかを伝える
// - 医療的に断定しない文章

// # sortOrder
// - 同じ栄養素・同じ種類の提案をする場合の表示する順番を指定
// - FOOD は 1・2 ACTION は 1


// ### 食品・行動提案 × 栄養素 マスター の型を定義
type NutrientRecommendationSeed = {
  nutrientId: string;
  type: RecommendationType;
  title: string;
  description: string;
  sortOrder: number;
};



// ### 食品・行動提案 × 栄養素 データを追加
const nutrientRecommendations: NutrientRecommendationSeed[] = [
  // # タンパク質
  {
    nutrientId: "protein",
    type: RecommendationType.FOOD,
    title: "肉・魚・卵を取り入れる",
    description: "肉・魚・卵などは、たんぱく質を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "protein",
    type: RecommendationType.FOOD,
    title: "大豆製品を活用する",
    description: "豆腐・納豆・豆乳などの大豆製品も、たんぱく質を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "protein",
    type: RecommendationType.ACTION,
    title: "毎食たんぱく質を意識する",
    description: "主食だけで済ませず、毎食たんぱく質を含む食品を取り入れられるか振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # 食物繊維
  {
    nutrientId: "fiber",
    type: RecommendationType.FOOD,
    title: "野菜を一品追加する",
    description: "野菜は食物繊維を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "fiber",
    type: RecommendationType.FOOD,
    title: "きのこ・海藻を取り入れる",
    description: "きのこ類や海藻類は食物繊維を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "fiber",
    type: RecommendationType.ACTION,
    title: "野菜から食べ始める",
    description: "食事では野菜から食べ始められるか振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # ビタミンB
  {
    nutrientId: "vitaminB",
    type: RecommendationType.FOOD,
    title: "豚肉を取り入れる",
    description: "豚肉はビタミンB群を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "vitaminB",
    type: RecommendationType.FOOD,
    title: "納豆や卵を取り入れる",
    description: "納豆や卵はビタミンB群を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "vitaminB",
    type: RecommendationType.ACTION,
    title: "主食だけの食事を減らす",
    description: "主食だけで済ませる日がないか振り返ってみましょう。無理のない範囲でおかずを組み合わせる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # omega3(オメガ3脂肪酸)
  {
    nutrientId: "omega3",
    type: RecommendationType.FOOD,
    title: "青魚を取り入れる",
    description: "青魚はオメガ3脂肪酸を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "omega3",
    type: RecommendationType.FOOD,
    title: "くるみを取り入れる",
    description: "くるみなどのナッツ類も、オメガ3脂肪酸を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "omega3",
    type: RecommendationType.ACTION,
    title: "魚料理を選ぶ日を作る",
    description: "魚料理を選ぶ日を作れるか振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # vitaminC(ビタミンC)
  {
    nutrientId: "vitaminC",
    type: RecommendationType.FOOD,
    title: "果物を取り入れる",
    description: "みかん・キウイ・いちごなどは、ビタミンCを含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "vitaminC",
    type: RecommendationType.FOOD,
    title: "野菜を取り入れる",
    description: "ブロッコリーやパプリカは、ビタミンCを含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "vitaminC",
    type: RecommendationType.ACTION,
    title: "毎日果物や野菜を取り入れる",
    description: "毎日の食事で果物や野菜を取り入れられるか振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # water(水分)
  {
    nutrientId: "water",
    type: RecommendationType.FOOD,
    title: "汁物を取り入れる",
    description: "味噌汁やスープなどは、水分を摂る方法の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "water",
    type: RecommendationType.FOOD,
    title: "水分を含む果物を取り入れる",
    description: "スイカやオレンジなどは、水分を多く含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "water",
    type: RecommendationType.ACTION,
    title: "こまめな水分補給を意識する",
    description: "こまめな水分補給ができているか振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # vitaminD(ビタミンD)
  {
    nutrientId: "vitaminD",
    type: RecommendationType.FOOD,
    title: "鮭やサバを取り入れる",
    description: "鮭やサバは、ビタミンDを含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "vitaminD",
    type: RecommendationType.FOOD,
    title: "きのこ類を取り入れる",
    description: "きのこ類は、ビタミンDを含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "vitaminD",
    type: RecommendationType.ACTION,
    title: "日光を浴びる時間を作る",
    description: "日光を浴びる時間を作れるか生活習慣を振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
  // # iron(鉄)
  {
    nutrientId: "iron",
    type: RecommendationType.FOOD,
    title: "赤身肉やレバーを取り入れる",
    description: "赤身肉やレバーは、鉄を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 1,
  },
  {
    nutrientId: "iron",
    type: RecommendationType.FOOD,
    title: "ほうれん草や大豆製品を取り入れる",
    description: "ほうれん草や大豆製品は、鉄を含む食品の一つです。食生活を振り返る際の選択肢として、無理のない範囲で取り入れてみましょう。",
    sortOrder: 2,
  },
  {
    nutrientId: "iron",
    type: RecommendationType.ACTION,
    title: "鉄を含む食品を意識して選ぶ",
    description: "鉄を含む食品を選ぶ機会があるか振り返ってみましょう。無理のない範囲で続けられる方法を探してみましょう。",
    sortOrder: 1,
  },
];


// =====================================================================================================================
// 【食品マスター】
// # 食品ごとに 表示名 と 分類 を紐付け
// - 食品ID(Ingredient.id)1件に対して 表示名(name) と 分類(category) を紐付けている

// # id: "..."
// - DB内部で食材を特定するための固有のID
// - 現在のschema では、"id String @id @default(cuid())" のため ID を省略すると毎回自動生成される。
// 自動生成ID だけに頼ると、後の "IngredientNutrient" や "RecipeIngredient" で参照しづらくなる。
// - 固有ID として使用することで別の配列からでもそのまま固有ID を使用可能にする。

// # name: "..."
// - 画面に表示する食品名
// - ingredients.name には、@unique が付いているため、同じ食品名を重複登録できない。

// # category: "..."
// - 食品の分類
// - 将来的に、肉類だけ表示・魚介類だけ表示・野菜類だけ表示 という絞り込みに使用可能。


// ### 食品マスターの型を定義
type IngredientSeed = {
  id: string;
  name: string;
  category: string | null;
};



// ### 食品データ を追加
const ingredients: IngredientSeed[] = [
  {
    id: "ingredient_chicken_breast",
    name: "鶏むね肉",
    category: "肉類",
  },
  {
    id: "ingredient_salmon",
    name: "鮭",
    category: "魚介類",
  },
  {
    id: "ingredient_egg",
    name: "卵",
    category: "卵類",
  },
  {
    id: "ingredient_tofu",
    name: "豆腐",
    category: "豆類",
  },
  {
    id: "ingredient_natto",
    name: "納豆",
    category: "豆類",
  },
  {
    id: "ingredient_barley",
    name: "大麦",
    category: "穀類",
  },
  {
    id: "ingredient_sweet_potato",
    name: "さつまいも",
    category: "いも類",
  },
  {
    id: "ingredient_burdock",
    name: "ごぼう",
    category: "野菜類",
  },
  {
    id: "ingredient_lean_beef",
    name: "牛赤身肉",
    category: "肉類",
  },
  {
    id: "ingredient_clam",
    name: "あさり",
    category: "魚介類",
  },
  {
    id: "ingredient_komatsuna",
    name: "小松菜",
    category: "野菜類",
  },
  {
    id: "ingredient_spinach",
    name: "ほうれん草",
    category: "野菜類",
  },
  {
    id: "ingredient_red_bell_pepper",
    name: "赤パプリカ",
    category: "野菜類",
  },
  {
    id: "ingredient_broccoli",
    name: "ブロッコリー",
    category: "野菜類",
  },
  {
    id: "ingredient_kiwi",
    name: "キウイ",
    category: "果実類",
  },
  {
    id: "ingredient_strawberry",
    name: "いちご",
    category: "果実類",
  },
  {
    id: "ingredient_mackerel",
    name: "さば",
    category: "魚介類",
  },
  {
    id: "ingredient_dried_shiitake",
    name: "干ししいたけ",
    category: "きのこ類",
  },
  {
    id: "ingredient_pork",
    name: "豚肉",
    category: "肉類",
  },
  {
    id: "ingredient_sardine",
    name: "いわし",
    category: "魚介類",
  },
  {
    id: "ingredient_walnut",
    name: "くるみ",
    category: "種実類",
  },
  {
    id: "ingredient_water",
    name: "水",
    category: "飲料",
  },
  {
    id: "ingredient_barley_tea",
    name: "麦茶",
    category: "飲料",
  },
  {
    id: "ingredient_cucumber",
    name: "きゅうり",
    category: "野菜類",
  },
  {
    id: "ingredient_tomato",
    name: "トマト",
    category: "野菜類",
  },
];




// =====================================================================================================================
// 【食品×栄養素 マスター】
// # 1件の 食品×1件の栄養素 を紐付け
// 1件の 食品ID(ingredientId) に対して、1件の栄養素ID(nutrientId)紐付けている。

// # 同じ食品に違う栄養素名の組み合わせも登録している。
// 食品に対して含まれている栄養素が1つだけではない食品が存在するため
// 例.
// 鮭は3回追加している
// ingredient_salmon × vitaminD
// ingredient_salmon × vitaminB
// ingredient_salmon × omega3


// # ingredientId: 固有の食品ID
// # nutrientId: 栄養素ID
// # approxAmount: 食品100gあたりの栄養量(現在は未登録のため null)



// ### 食品×栄養素 マスター の型を定義
type IngredientNutrientSeed = {
  ingredientId: string;
  nutrientId: string;
  approxAmount: number | null;
};



// ### 食品×栄養素 データを追加
const ingredientNutrients: IngredientNutrientSeed[] = [
  // # タンパク質
  {
    ingredientId: "ingredient_chicken_breast",
    nutrientId: "protein",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_salmon",
    nutrientId: "protein",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_egg",
    nutrientId: "protein",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_tofu",
    nutrientId: "protein",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_natto",
    nutrientId: "protein",
    approxAmount: null,
  },
  // # 食物繊維
  {
    ingredientId: "ingredient_barley",
    nutrientId: "fiber",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_sweet_potato",
    nutrientId: "fiber",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_burdock",
    nutrientId: "fiber",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_natto",
    nutrientId: "fiber",
    approxAmount: null,
  },
  // # 鉄
  {
    ingredientId: "ingredient_lean_beef",
    nutrientId: "iron",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_clam",
    nutrientId: "iron",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_komatsuna",
    nutrientId: "iron",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_spinach",
    nutrientId: "iron",
    approxAmount: null,
  },

  // # ビタミンC
  {
    ingredientId: "ingredient_red_bell_pepper",
    nutrientId: "vitaminC",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_broccoli",
    nutrientId: "vitaminC",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_kiwi",
    nutrientId: "vitaminC",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_strawberry",
    nutrientId: "vitaminC",
    approxAmount: null,
  },

  // # ビタミンD
  {
    ingredientId: "ingredient_salmon",
    nutrientId: "vitaminD",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_mackerel",
    nutrientId: "vitaminD",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_dried_shiitake",
    nutrientId: "vitaminD",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_egg",
    nutrientId: "vitaminD",
    approxAmount: null,
  },

  // # ビタミンB群
  {
    ingredientId: "ingredient_pork",
    nutrientId: "vitaminB",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_salmon",
    nutrientId: "vitaminB",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_egg",
    nutrientId: "vitaminB",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_natto",
    nutrientId: "vitaminB",
    approxAmount: null,
  },

  // # オメガ3脂肪酸
  {
    ingredientId: "ingredient_salmon",
    nutrientId: "omega3",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_mackerel",
    nutrientId: "omega3",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_sardine",
    nutrientId: "omega3",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_walnut",
    nutrientId: "omega3",
    approxAmount: null,
  },

  // # 水分
  {
    ingredientId: "ingredient_water",
    nutrientId: "water",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_barley_tea",
    nutrientId: "water",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_cucumber",
    nutrientId: "water",
    approxAmount: null,
  },
  {
    ingredientId: "ingredient_tomato",
    nutrientId: "water",
    approxAmount: null,
  },
];


// =====================================================================================================================
// 【料理マスタ】
// # 料理に 表示名 を登録する。
// 料理ID(recipes.id)1件に、表示名(name) を紐付けている

// # 診断結果画面で「主な料理」として表示する料理名を登録する

// # 現在は料理名だけを登録し、管理。

// # 詳しい作り方は将来のレシピ機能で追加する

// # id: `
// - DB内部で料理を特定するための固有ID
// # `name: `
// - 画面に表示するおすすめ料理名


// ### 料理マスタの型を定義
// - 料理1件がどの項目を持つかを定義している
type RecipeSeed = {
  id: string;
  name: string;
};


// ### 料理データを追加
const recipes: RecipeSeed[] = [
  {
    id: "recipe_oyakodon",
    name: "親子丼",
  },
  {
    id: "recipe_grilled_salmon",
    name: "焼き鮭",
  },
  {
    id: "recipe_hiyayakko",
    name: "冷ややっこ",
  },
  {
    id: "recipe_natto_rice",
    name: "納豆ご飯",
  },
  {
    id: "recipe_barley_rice",
    name: "麦ご飯",
  },
  {
    id: "recipe_sweet_potato_miso_soup",
    name: "さつまいものみそ汁",
  },
  {
    id: "recipe_kinpira_burdock",
    name: "きんぴらごぼう",
  },
  {
    id: "recipe_clam_miso_soup",
    name: "あさりのみそ汁",
  },
  {
    id: "recipe_spinach_sesame_salad",
    name: "ほうれん草のごまあえ",
  },
  {
    id: "recipe_beef_komatsuna_stir_fry",
    name: "牛肉と小松菜のオイスター炒め",
  },
  {
    id: "recipe_broccoli_salad",
    name: "ブロッコリーサラダ",
  },
  {
    id: "recipe_bell_pepper_stir_chicken_breast_fry",
    name: "赤パプリカと鶏むね肉のチンジャオロース",
  },
  {
    id: "recipe_kiwi_strawberry_fruit_salad",
    name: "キウイといちごのフルーツサラダ",
  },
  {
    id: "recipe_grilled_mackerel",
    name: "焼きさば",
  },
  {
    id: "recipe_dried_shiitake_egg_soup",
    name: "干ししいたけと卵のスープ",
  },
  {
    id: "recipe_pork_ginger",
    name: "豚のしょうが焼き",
  },
  {
    id: "recipe_sardine_simmer",
    name: "いわしの煮付け",
  },
  {
    id: "recipe_vegetable_soup",
    name: "野菜スープ",
  },
  {
    id: "recipe_cucumber_tomato_salad",
    name: "きゅうりとトマトのサラダ",
  },
];

// =====================================================================================================================
// 【料理×食品マスタ】
// # 1件の料理×主要な食品(複数可) を紐付け
// 1件の料理ID(recipeIngredients.recipeId) に対して複数の食品ID(ingredientId) を紐付けている

// # ここでは、料理 と 食品 の関連だけを管理する。
// - 現在は診断結果で料理を提案するための最小データを登録する
// - 詳しい材料や正確な分量は将来のレシピ機能で追加予定


// # recipeId:
// - 料理マスタで定義した料理ID を使用し、料理を指定するID
// # ingredientId:
// - 食品マスタで定義した食品ID を使用し、食品を指定するID



// ### 料理×食品・分量マスタ の型 を定義
type RecipeIngredientSeed = {
  recipeId: string;
  ingredientId: string;
};


// ### 料理×食品 の 関連データを追加
const recipeIngredients: RecipeIngredientSeed[] = [
  // # 親子丼
  {
    recipeId: "recipe_oyakodon",
    ingredientId: "ingredient_chicken_breast",
  },
  {
    recipeId: "recipe_oyakodon",
    ingredientId: "ingredient_egg",
  },
  // # 焼き鮭
  {
    recipeId: "recipe_grilled_salmon",
    ingredientId: "ingredient_salmon",
  },
  // # 冷やっこ
  {
    recipeId: "recipe_hiyayakko",
    ingredientId: "ingredient_tofu",
  },
  // # 納豆ご飯
  {
    recipeId: "recipe_natto_rice",
    ingredientId: "ingredient_natto",
  },
  // # 麦ご飯
  {
    recipeId: "recipe_barley_rice",
    ingredientId: "ingredient_barley"
  },
  // # さつまいものみそ汁
  {
    recipeId: "recipe_sweet_potato_miso_soup",
    ingredientId: "ingredient_sweet_potato",
  },

  // # きんぴらごぼう
  {
    recipeId: "recipe_kinpira_burdock",
    ingredientId: "ingredient_burdock",
  },

  // # あさりのみそ汁
  {
    recipeId: "recipe_clam_miso_soup",
    ingredientId: "ingredient_clam",
  },

  // # ほうれん草のごまあえ
  {
    recipeId: "recipe_spinach_sesame_salad",
    ingredientId: "ingredient_spinach",
  },

  // # 牛肉と小松菜のオイスター炒め
  {
    recipeId: "recipe_beef_komatsuna_stir_fry",
    ingredientId: "ingredient_lean_beef",
  },
  {
    recipeId: "recipe_beef_komatsuna_stir_fry",
    ingredientId: "ingredient_komatsuna",
  },

  // # ブロッコリーサラダ
  {
    recipeId: "recipe_broccoli_salad",
    ingredientId: "ingredient_broccoli",
  },

  // # 赤パプリカと鶏むね肉のチンジャオロース
  {
    recipeId: "recipe_bell_pepper_stir_chicken_breast_fry",
    ingredientId: "ingredient_red_bell_pepper",
  },
  {
    recipeId: "recipe_bell_pepper_stir_chicken_breast_fry",
    ingredientId: "ingredient_chicken_breast",
  },

  // # キウイといちごのフルーツサラダ
  {
    recipeId: "recipe_kiwi_strawberry_fruit_salad",
    ingredientId: "ingredient_kiwi",
  },
  {
    recipeId: "recipe_kiwi_strawberry_fruit_salad",
    ingredientId: "ingredient_strawberry",
  },

  // # 焼きさば
  {
    recipeId: "recipe_grilled_mackerel",
    ingredientId: "ingredient_mackerel",
  },

  // # 干ししいたけと卵のスープ
  {
    recipeId: "recipe_dried_shiitake_egg_soup",
    ingredientId: "ingredient_dried_shiitake",
  },
  {
    recipeId: "recipe_dried_shiitake_egg_soup",
    ingredientId: "ingredient_egg",
  },

  // # 豚のしょうが焼き
  {
    recipeId: "recipe_pork_ginger",
    ingredientId: "ingredient_pork",
  },

  // # いわしの煮付け
  {
    recipeId: "recipe_sardine_simmer",
    ingredientId: "ingredient_sardine",
  },

  // # 野菜スープ
  {
    recipeId: "recipe_vegetable_soup",
    ingredientId: "ingredient_water",
  },
  {
    recipeId: "recipe_vegetable_soup",
    ingredientId: "ingredient_tomato",
  },
  {
    recipeId: "recipe_vegetable_soup",
    ingredientId: "ingredient_broccoli",
  },

  // # きゅうりとトマトのサラダ
  {
    recipeId: "recipe_cucumber_tomato_salad",
    ingredientId: "ingredient_cucumber",
  },
  {
    recipeId: "recipe_cucumber_tomato_salad",
    ingredientId: "ingredient_tomato",
  },
];






// =====================================================================================================================
// 【料理×栄養素マスタ】

// 【役割】
// # どの料理がどの栄養素のおすすめ料理なのかを管理する

// # 診断結果画面で「おすすめ料理」を表示するため

// # 現在は料理と栄養素の関連のみを登録する


// # `recipeId: `
// - どの料理なのか 識別ID
// 料理マスタで定義した料理ID を使用し、料理を指定するID

// # `nutrientId: `
// - どの栄養素なのか 識別ID
// 栄養素マスタで定義した栄養素ID を使用し、栄養素を指定するID


// ### 料理×栄養素マスタ の型を定義
type RecipeNutrientSeed = {
  recipeId: string;
  nutrientId: string;
};

// ### 料理×栄養素マスタ の 関連データを追加
const recipeNutrients: RecipeNutrientSeed[] = [
  // # タンパク質
  {
    recipeId: "recipe_oyakodon",
    nutrientId: "protein",
  },
  {
    recipeId: "recipe_grilled_salmon",
    nutrientId: "protein",
  },
  {
    recipeId: "recipe_hiyayakko",
    nutrientId: "protein",
  },
  {
    recipeId: "recipe_natto_rice",
    nutrientId: "protein",
  },
  // # 食物繊維
  {
    recipeId: "recipe_barley_rice",
    nutrientId: "fiber",
  },
  {
    recipeId: "recipe_sweet_potato_miso_soup",
    nutrientId: "fiber",
  },
  {
    recipeId: "recipe_kinpira_burdock",
    nutrientId: "fiber",
  },
  {
    recipeId: "recipe_natto_rice",
    nutrientId: "fiber",
  },
  // # 鉄
  {
    recipeId: "recipe_clam_miso_soup",
    nutrientId: "iron",
  },
  {
    recipeId: "recipe_spinach_sesame_salad",
    nutrientId: "iron",
  },
  {
    recipeId: "recipe_beef_komatsuna_stir_fry",
    nutrientId: "iron",
  },

  // # ビタミンC
  {
    recipeId: "recipe_broccoli_salad",
    nutrientId: "vitaminC",
  },
  {
    recipeId: "recipe_bell_pepper_stir_chicken_breast_fry",
    nutrientId: "vitaminC",
  },
  {
    recipeId: "recipe_kiwi_strawberry_fruit_salad",
    nutrientId: "vitaminC",
  },

  // # ビタミンD
  {
    recipeId: "recipe_grilled_salmon",
    nutrientId: "vitaminD",
  },
  {
    recipeId: "recipe_grilled_mackerel",
    nutrientId: "vitaminD",
  },
  {
    recipeId: "recipe_dried_shiitake_egg_soup",
    nutrientId: "vitaminD",
  },

  // # ビタミンB群
  {
    recipeId: "recipe_pork_ginger",
    nutrientId: "vitaminB",
  },
  {
    recipeId: "recipe_grilled_salmon",
    nutrientId: "vitaminB",
  },
  {
    recipeId: "recipe_natto_rice",
    nutrientId: "vitaminB",
  },
  {
    recipeId: "recipe_oyakodon",
    nutrientId: "vitaminB",
  },

  // # オメガ3脂肪酸
  {
    recipeId: "recipe_grilled_salmon",
    nutrientId: "omega3",
  },
  {
    recipeId: "recipe_grilled_mackerel",
    nutrientId: "omega3",
  },
  {
    recipeId: "recipe_sardine_simmer",
    nutrientId: "omega3",
  },

  // # 水分
  {
    recipeId: "recipe_vegetable_soup",
    nutrientId: "water",
  },
  {
    recipeId: "recipe_cucumber_tomato_salad",
    nutrientId: "water",
  },
];


// =====================================================================================================================






// # prisma.$transaction(...)で、途中で1件でも失敗した場合、全部無かったことにする

// # $transactionとは
// - Prisma の DB処理(Promise)だけ を配列にして受け取る
// - $transaction(...)内で複数mapを使う時は「...」で初めて展開し出す。

// # upsertで「あれば update / なければ create」
// - 何回実行しても壊れない


async function main() {
  await prisma.$transaction([
    // ### `nutrients`
    // # 栄養素マスター を DB に 登録処理
    // - 定義した 栄養素マスター(`const nutrients = [{...},{...}]`)
    // を DB(Prisma) に 登録する処理

    // # 栄養素データを1件ずつ DB操作へ変換する

    // # 同じ栄養素ID(Nutrient.id)が既存レコードにあれば更新(update)、なければ新規作成(create)する

    ...nutrients.map ((nutrient) =>
      prisma.nutrient.upsert({
        where: {
          id: nutrient.id
        },
        update: {
          name: nutrient.name,
          unit: nutrient.unit,
          dailyStandard: nutrient.dailyStandard,
        },
        create: nutrient
      })
    ),


    // ### `ingredients`
    // # 食品マスター を DB に登録処理
    // - 定義した 食品マスター(`const ingredients: IngredientSeed[] = [{...},{...}]`)
    // を DB(Prisma) に 登録する処理

    // # 食品データを1件ずつ DB操作へ変換する

    // # 同じ食品ID(Ingredient.id)が既存レコードに あれば更新(update)、なければ新規作成(create)する
    // 同じIngredient.id が存在する？
    // ├─ ある
    // │  └─ name・categoryを更新
    // └─ ない
    //     └─ 新しく作成

    ...ingredients.map((ingredient) =>
      prisma.ingredient.upsert({
        where: {
          id: ingredient.id,
        },
        update: {
          name: ingredient.name,
          category: ingredient.category,
        },
        create: ingredient,
      })
    ),


    // ### `recipes`
    // # 料理マスター を DB に登録処理
    // - 定義した 料理マスター(`const recipes: RecipeSeed[] = [{...},{...}]`)
    // を DB(Prisma) に登録する処理

    // # 料理データを1件ずつDB操作へ変換する

    // # 同じRecipe.Id が 既存レコードに あれば更新(update)、なければ新規作成(create)する
    // 同じRecipe.idがある？
    //  ├─ ある
    //  │  └─ 料理名(name)を更新
    //  └─ ない
    //      └─ id と 料理名 で新しく作成

    ...recipes.map((recipe) =>
      prisma.recipe.upsert({
        where: {
          id: recipe.id,
        },
        update: {
          name: recipe.name,
        },
        create: recipe,
      })
    ),





    // ### `ingredientNutrients`
    // # 食品 × 栄養素 マスター を DB に登録処理
    // - 定義した 食品(Ingredient) × 栄養素(Nutrient) マスター(`const ingredientNutrients: IngredientNutrientSeed[] = [{...},{...}]`)
    // を DB(Prisma) に 登録する処理

    // # 食品 × 栄養素 関連データ を1件ずつDB操作へ変換する

    // # 食品ID(ingredientId) × 栄養素ID (nutrientId) が同じ組み合わせのID(ingredientNutrient.ingredientId_nutrientId)が
    // 既存レコードに あれば更新(update)、なければ新規作成(create)する

    // # @@unique([ingredientId, nutrientId])
    // Schema の複合ユニークキーを使用

    ...ingredientNutrients.map((link) =>
      prisma.ingredientNutrient.upsert({
        where: {
          ingredientId_nutrientId: {
            ingredientId: link.ingredientId,
            nutrientId: link.nutrientId,
          },
        },
        update: {
          approxAmount: link.approxAmount,
        },
        create: link,
      })
    ),



    // ### `recipeIngredients`
    // # 料理 × 食品 マスター を DB に登録処理
    // - 定義した 料理(Recipe) × 食品(Ingredient) マスター(`const recipeIngredients: RecipeIngredientSeed[] = [{...},{...}]`)
    // を DB(Prisma) に登録する処理

    // # 料理 × 食品 関連データ を1件ずつDB操作へ変換する。

    // # 同じ recipeId × ingredientId があれば更新(update)、なければ新規作成(create)する

    // # Schema の複合ユニークキー"@@unique([recipeId, ingredientId])" を利用する
    // 同じ料理×同じ食品 を重複登録できないようにするため(1度登録した内容(組み合わせ)は登録不可)

    // # update: {}
    // 現在、RecipeIngredient には更新する項目がないため `{}` とする。
    // 識別対象は `recipeId` と `ingredientId` (この2つは複合ユニークキーそのもののため、既存データが見つかった場合、変更不要。)
    // ある
    // → 何も更新しない(update: {},)

    // ない
    // → 新規作成する(create: link,)

    ...recipeIngredients.map((link) =>
      prisma.recipeIngredient.upsert({
        where: {
          recipeId_ingredientId: {
            recipeId: link.recipeId,
            ingredientId: link.ingredientId,
          },
        },
        update: {},
        create: link,
      })
    ),



    // ### `recipeNutrients`
    // # 料理 × 栄養素 マスター を DB に登録処理
    // - 定義した Recipe(料理) × Nutrient(栄養素) マスター(`const recipeNutrients: RecipeNutrientSeed[] = [{...},{...}]`)
    // を DB(Prisma) に登録する処理

    // # 料理 × 栄養素 関連データ を1件ずつDB操作へ変換する。

    // # 同じ recipeId × nutrientId があれば更新(update)、なければ新規作成(create)する

    // # Schema の複合ユニークキー"@@unique([recipeId, nutrientId])" を利用する

    // # 現在、recipeNutrient には更新する項目がないため `{}` とする

    // # 識別対象は `recipeId` と `nutrientId` (この2つは複合ユニークキーそのもののため、既存データが見つかった場合、変更不要。)
    // ある
    // → 何も更新しない(update: {},)

    // ない
    // → 新規作成する(create: link,)

    ...recipeNutrients.map((link) =>
      prisma.recipeNutrient.upsert({
        where: {
          recipeId_nutrientId: {
            recipeId: link.recipeId,
            nutrientId: link.nutrientId,
          },
        },
        update: {},
        create: link,
      })
    ),



    // ### `diagnosisQuestions`
    // # 診断質問マスター を DB に登録処理
    // - 定義した診断質問マスター(`const diagnosisQuestions = [{...},{...}]`)
    // を DB(Prisma) に 登録する処理

    // # 質問データを1件ずつDB操作へ変換する

    // # 同じ質問ID(DiagnosisQuestion.id) が既存レコードにあれば更新(update)、なければ新規作成(create)する

    // # `order` : 表示順

    ...diagnosisQuestions.map((question) =>
      prisma.diagnosisQuestion.upsert({
        where: {
          id: question.id
        },
        update: {
          order: question.order,
          questionText: question.questionText,
          nutrient: {
            connect: {
              id: question.nutrientId,
            },
          },
        },
        create: {
          id: question.id,
          order: question.order,
          questionText: question.questionText,
          nutrient: {
            connect: {
              id: question.nutrientId,
            },
          },
        },
      })
    ),



    // ### `nutrientRecommendations`
    // # 食品・行動提案 × 栄養素 マスター を DB に登録処理
    // - 定義した 食品・行動提案 × 栄養素 マスター(`const nutrientRecommendations: NutrientRecommendationSeed[] = [{...},{...}]`)
    // を DB(Prisma) に 登録する処理

    // # 提案データを1件ずつDB操作へ変換する

    // # 同じ提案ID(NutrientRecommendation.id) が既存レコードにあれば更新し(update)、なければ新規作成(create)する
    // 同じ nutrientId・type・title のデータがある？
    // ├─ ある(update)
    // │   → description と sortOrder を更新
    // │
    // └─ ない(create)
    //      → 新しく作成

    // # `nutrientId_type_title: {...}` :
    // Schema で定義した複合ユニークキー(nutrientId・type・title)を使う

    ...nutrientRecommendations.map((recommendation) =>
      prisma.nutrientRecommendation.upsert({
        where: {
          nutrientId_type_title: {
            nutrientId: recommendation.nutrientId,
            type: recommendation.type,
            title: recommendation.title,
          },
        },
        update: {
          description: recommendation.description,
          sortOrder: recommendation.sortOrder,
        },
        create: recommendation,
      })
    ),
  ]);
  console.log(
    [
      `seed完了:
      栄養素${nutrients.length}件、質問${diagnosisQuestions.length}件、提案${nutrientRecommendations.length}件、
      食品${ingredients.length}件、食品栄養リンク${ingredientNutrients.length}件、料理${recipes.length}件、
      料理食品リンク${recipeIngredients.length}件、料理栄養素リンク${recipeNutrients.length}件`
    ]
  );
}

// # `.finally(async () => { await prisma.$disconnect();});` で、DB接続リーク防止
main()
  .catch((error) => {
    console.error("seed 失敗:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

