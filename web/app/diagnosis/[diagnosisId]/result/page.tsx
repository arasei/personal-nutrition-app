// web/app/diagnosis/[diagnosisId]/result/page.tsx


// 【全体の概要】
// # URL の diagnosisId と ログイン中ユーザー の token を使って、
// 診断結果取得API(`web/app/api/diagnosis/[diagnosisId]/result/route.ts`) を呼び出し、診断結果を取得する。
// # 受け取った診断結果データ を チャート と ランキング と 食品/行動提案 で表示するページ



// 【役割】
// - URLから diagnosisId を取る
// - tokenをAPIに渡す
// - APIから診断結果(ランキング・前回差分・食品/行動提案)を受け取る
// - チャート・ランキング・提案 を画面に表示する



// 【ポイント】
// # フロント側は token を Authorization header に入れてAPIを呼ぶ

// # useSWR を使用して診断結果を取得する。

// # API の URL と token を組み合わせた配列 を SWRのkey として使用する。

// # token が 存在しない場合は key を null にし、新しい診断結果データ を 取得しない。

// # useSWR を使うことで、毎回変わる可能性がある [diagnosisId] にある diagnosisId を元に URL を作成している。
// そして、useSWR(...) 内で作成した取得関数を使い、その中で、URL を呼び出している

// # API側は supabase.auth.getUser(token) で本人確認する

// # session 取得は毎回 getSession せず useSupabaseSession で行う



// 【診断結果データ取得 と 画面遷移の役割について】
// # useSWR : 診断結果のデータ取得・取得状態・キャッシュ を 管理する。

// # useEffect : 認証状態に応じて、未ログイン時の画面遷移を行う。





// 【認証・認可について】
// # useSupabaseSession から isSessionLoading(認証状態) と token を取得し、
// Authorization header に token を付けて Authorization: Bearer <token> として 診断結果取得API に渡し、診断結果取得API を呼び出す。
// # API側では token から user.id を取得し、
// diagnosisId がログイン中ユーザー本人の診断か確認する
// # フロント側の取得条件チェックだけで、アクセスを許可するわけではない。





// 【SWR について】

// # SWR : 診断結果を取りに行く役割

// # [url, token] : どの診断結果かを区別する目印

// # fetch("api/diagnosis/start", ...)
// - 呼び出すAPI が毎回固定なので、URL を直接書いている

// # fetch(url, ...)
// - SWR から受け取ったAPI を使うため、毎回違う[diagnosisId] であるので url という変数にしている

// 例.
// useSWR(
//   shouldFetch ? `/api/diagnosis/${diagnosisId}/result` : null,
//   fetcher
// );

// ここでSWRに渡しているURLは、例えばこうなります。
// 例.
// diagnosisId = abc123
// /api/diagnosis/abc123/result

// - SWRは、そのURLを fetcher の引数として渡します。
// const fetcher = async (url: string) => {
// の url には、実際には以下が入ります。
// /api/diagnosis/abc123/result

// - そのため、
// const response = await fetch(url, {...}
// は、実質こう書いているのと同じです。
// const response = await fetch(
//   `/api/diagnosis/${diagnosisId}/result`,
//   {
//     method: "GET",
//     headers: {
//       Authorization: `Bearer ${token}`,
//     },
//   }
// );


// 【なぜ url にするのか】
// - SWR では、「APIのURL」と「取得関数」を分ける書き方をする
// 例.
// useSWR(APIのURL,データ取得関数);

// - このファイルの場合
// useSWR(
//   `/api/diagnosis/${diagnosisId}/result`,
//   fetcher
// );

// と書くことで、fetcher は「渡されたURLへGETする共通関数」になる
// 以下のように書ける

// const fetcher = async (url: string) => {
//   return fetch(url);
// };



// 【なぜ url だけでなく token も key に含めるのか？】
// # 同じ診断結果API を 異なる認証情報で利用する場合、SWR が別々の取得データとして識別できるようにするため
// 例.
// 利用者A ["/api/result", tokenA] → キャッシュA

// 利用者B ["/api/result", tokenB] → キャッシュB

// # ただし、SWR の key を分けること自体はアクセス権限の確認ではない。

// # 診断結果データを閲覧できるかどうかは、引き続きサーバー側 の API で確認する必要がある。



// 【SWRの流れ】
// diagnosisId
// ↓
// abc123
// ↓
// SWR のキーを作る
// ↓
// / api / diagnosis / abc123 / result
// ↓
// SWR が fetcher(url) を呼ぶ
// ↓
// url = "/api/diagnosis/abc123/result"
// ↓
// fetch(url) でAPIを呼ぶ




// 【SWRのキーについて】
// - このページでは、URLだけでなく [URL, token] をキーにする。
// - 同じURLでもtokenが異なる場合は、別のキーとして扱う。
// - 認証確認中・tokenがない・diagnosisIdがない場合は、キーをnullにする。
// - キーがnullの場合、新しい取得を開始しない。
// - キーをnullにするだけでは、開始済みの通信を中止したことにはならない。



// 【fetcherに渡る値について】
// - SWRはキーの配列 [URL, token] を、そのままfetcherへ渡す。
// - fetcherでは [url, requestToken] として取り出す。
// - urlをfetch先に使い、requestTokenをAuthorizationヘッダーへ設定する。
// - キーに含まれるtokenと、APIへ送るtokenを一致させる。



// 【キャッシュについて】
// - fetchのcache: "no-store"は、HTTPキャッシュを制御する。
// - SWRのキャッシュは、SWRのキーと設定で別途管理する。
// - keepPreviousData: falseで、変更前のキーのデータを引き継いで表示しない。
// - AuthCacheSyncは、認証変更時に古いtokenの診断関連SWRデータを整理する。
// - DBに保存された診断履歴は削除しない。
















// 【このファイル内の流れ】

// `web/app/diagnosis/[diagnosisId]/result/page.tsx`
//   ↓
// page.tsx が URL から diagnosisId を取得
//   ↓
// 認証
// useSupabaseSession で token と isSessionLoading(認証確認中の状態) を取得し、ログイン確認
//   ↓
// 指定した条件 (!isSessionLoading と token と diagnosisId) が揃った場合、[`/api/diagnosis/${diagnosisId}/result`, token] を元に 診断結果取得API を呼び出すための url を SWRキー(resultKey) として作成。
//   ↓
// useSWR(resultKey, fetcher) で データ取得
// fetcher: 指定したデータの取得するための共通関数)
// resultKey: 呼び出し条件を指定しているAPIのURL と token を組み合わせたSWRキー。
// - 取得条件が揃わない場合は null
//   ↓
// fetcher(共通関数) が [url, requestToken] を受け取り、 fetch(url) を実行し、
// GET /api/diagnosis/[diagnosisId]/result を行う
// API(`web/app/api/diagnosis/[diagnosisId]/result.route.ts`) を呼びだす。
// API が毎回違うため、SWR を使用している
//   ↓
// `web/app/api/diagnosis/[diagnosisId]/result.route.ts`
//   ↓
// API側 で Authorization header に token を受け取る
//   ↓
// API側で supabase.auth.getUser(token) で token を検証
//   ↓
// user.id と diagnosisId で本人の診断だけ取得
//   ↓
// ranking / diffranking を作成
//   ↓
// JSON形式で本人の診断結果だけフロント(`web/app/diagnosis/[diagnosisId]/result/page.tsx`)に返す
//   ↓
// `web/app/diagnosis/[diagnosisId]/result/page.tsx`
//   ↓
// フロント側が画面にチャート と ランキング と 提案 を表示
//   ↓
// 「今回の履歴詳細を見る」・「マイページ」 の<Link>...</Link> から
// `web/app/history/[diagnosisId]/page.tsx`・`web/app/mypage/page.tsx` へ遷移可能





// 【全体の流れ】

// AnswerForm.tsx に結果ページURL を返す
// ↓
// `web/app/api/diagnosis/answers/route.ts` から返ってきた nextHref に router.push で遷移
// 次の質問ページ(`web/app/diagnosis/step/[step]/page.tsx`) 
// or
// 結果ページ(`web/app/diagnosis/[diagnosisId]/result/page.tsx`)
// ↓
// `web/app/diagnosis/[diagnosisId]/result/page.tsx`
// ↓
// useParams で URL から diagnosisId を取得
// ↓
// useSupabaseSession で token(ログイン状態) を取得
// ↓
// token と diagnosisId が揃ったら SWR が動かす
// ↓
// SWR で作成した、fetcher(指定したデータの取得するための共通関数) で `/api/diagnosis/[diagnosisId]/result` を呼ぶ
// ↓
// `web/app/api/diagnosis/[diagnosisId]/result/route.ts`
// ↓
// GET /api/diagnosis/[diagnosisId]/result
// ↓
// 認証
// getAuthenticatedUser(request) で token を検証し、ログイン中ユーザーかどうかを確認し、取得
// ↓
// ログイン中ユーザー情報を取得後、user.id を取得し、使用可能
// ↓
// 認可
// Prismaで diagnosisId + user.id で本人の診断かどうかを確認
// ↓
// URL の [id] から params で診断ID(diagnosisId) を取得
// ↓
// diagnosisId + user.id + COMPLETED で本人の診断だけ取得
// ↓
// 栄養素スコアランキング(ranking) 作成
// ↓
// 前回診断スコア(previousDiagnosis) を取得
// ↓
// 前回との差分(diffRanking) 作成
// ↓
// `web/app/diagnosis/[diagnosisId]/result/page.tsx` に ranking / diffRanking を返す(本人の診断結果をJSON形式で返す)
// ↓
// `web/app/diagnosis/[diagnosisId]/result/page.tsx` で画面に診断結果(チャート と ランキング と 提案) を表示





"use client";

import LinkButton from "@/components/ui/LinkButton";
import useSWR from "swr";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import SafeRadarChart from "@/components/SafeRadarChart";
import { useSupabaseSession } from "@/app/_hooks/useSupabaseSession";
// # APIから受け取る診断結果データの型を読み込む
import type {
  DiagnosisResultResponse,
  ApiErrorResponse,
} from "@/types/diagnosisApi";
import { PageLoading } from "@/components/ui/PageLoading";
import Card from "@/components/ui/Card";
import ErrorMessage from "@/components/ui/ErrorMessage";


// # DiagnosisResultResponse
// - APIから受け取るデータの型
// - DiagnosisResultResponse には成功時のデータと失敗時のデータの両方が入る可能性がある

// # type DiagnosisResultSuccessResponse = ...
// - DiagnosisResultResponse の中から success: true の型(成功時のデータ)だけを取り出す
type DiagnosisResultSuccessResponse = Extract<
  DiagnosisResultResponse,
  { success: true }
>;



// # このページはブラウザ側で動くので、最初に await で止まる形ではない。
// # useSupabaseSession で 認証状態を確認・useSWR で診断結果データを取得。
// - データ取得結果によって画面表示を変更して表示する。
export default function ResultPage() {
  // # URLの [diagnosisId] を取得する
  const params = useParams<{ diagnosisId: string }>();
  const router = useRouter();
  // # URLから診断IDを取り出す
  const diagnosisId = params.diagnosisId;

  // # ログイン中の token と ログイン状態を確認中かどうかを取得する(ログイン確認)
  // - session 取得処理をページごとに書かず、共通フックにまとめて実行
  // - SWR にも isLoading があるため、名前がぶつからないように useSupabaseSession の isLoading は isSessionLoading と名前を変える
  const { token, isLoading: isSessionLoading } = useSupabaseSession();

  // # SWRのキー [URL, token] を受け取る 取得関数
  // - SWRキーの token を requestToken として取り出し、その取得の認証に使用する。
  // - この関数の中で SWR で指定したURL(url) を fetch(url)を行い、取得し、API を呼び出し、結果を処理する
  const fetcher = async ([url, requestToken]: [string, string],): Promise<DiagnosisResultSuccessResponse> => {
    // # 取得した token(requestToken) に Bearer を付けて Authorization header に入れて API へ渡す。
    // - useSupabaseSession.ts が返している token は access_token の文字列。
    // # フロント側でAPIへ送る時は 「Bearer 」 を付ける必要がある
    // - fetcherでは、SWRキーから取り出した同じ値を requestToken として使用する。
    // API側の getAuthenticatedUser.ts が期待している形は以下の状態のため
    // Authorization: `Bearer ${requestToken}`
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${requestToken}`,
      },
      // # HTTPキャッシュを使用しない。
      // # SWRのキャッシュは別途キーで使用し、管理している。
      cache: "no-store",// 診断結果は毎回最新のものを表示する必要があるのでキャッシュしない
    });

    // # API から返ってきたレスポンスをJSONとして取得
    const responseData: DiagnosisResultResponse = await response.json();

    // # HTTP処理がエラーの場合の処理
    if (!response.ok) {
      const errorData = responseData as ApiErrorResponse;
      throw new Error(errorData.message ?? "結果取得に失敗しました");
    }

    // # API処理がエラーの場合(success: false)の処理
    if (!responseData.success) {
      throw new Error(responseData.message ?? "結果取得に失敗しました");
    }

    // # 成功時のデータだけをSWRに返す
    return responseData;
  };

  // # SWR によって データ取得条件(session の読み込みが終わっている(ログイン確認)・token がある・diagnosisId(診断ID) がある かどうか) を管理する
  // - 管理するために必要な SWRのキー(resultKey) を作成する際に token の存在確認 を行うことで データのキー と APIに送るtoken を一致させている

  // # 指定したデータ取得条件が揃ったときだけ APIを呼び出すための SWRキー を作成し、API を呼び出す。

  // # この取得条件のチェックは、token の有効性を検証しているのではない。
  // # 期限切れ や 不正なtoken の判定 は API側で行う
  // # キー を null にしても、開始済みの通信を自動的い取り消したことにはならない
  const resultKey: [string, string] | null = !isSessionLoading && token && diagnosisId ? [`/api/diagnosis/${diagnosisId}/result`, token] : null;


  // # 指定したデータ取得条件が false の場合、resultKey を null にして、APIを呼び出しを開始しない。
  // - 指定した条件が揃っているときだけSWR の fetcher 実行することで resultKey を元に fetchし API を呼び出す
  // - SWR は 第1引数に null を渡すと API を呼び出さないので、resultKey の条件 が false のときは resultKey が null となる。
  // # useSWR に null を を渡してデータ取得 と API呼び出し を 中止する。
  const {
    data,
    error,
    isLoading,
  } = useSWR(resultKey, fetcher, {
    // # 認証や診断ID が変わった時、前のキーのデータを表示しない
    // - キー変更後に、変更前のキーのデータを引き継いで表示しない
    keepPreviousData: false,

    // # この画面では取得失敗時に自動でもう一度、今回の診断結果取得を行わない。
    // - エラーを優先して表示するため
    // - 通信を復旧した(診断結果ページを一度離れた後、もう一度診断結果ページにアクセスした)場合は、再読み込みで確認を行う。

    // # shouldRetryOnError: false
    // - 取得エラー後の自動リトライ取得を無効にする。
    // - 今回の診断結果を表示しない状態にするために必要
    shouldRetryOnError: false,
  });


  // # session 確認後、token が無ければ(未ログイン)ログインページへ遷移する
  // # useEffect で、未ログイン時の場合のリダイレクト処理を行う
  useEffect(() => {

    if (!isSessionLoading && !token) {
      router.replace("/login");
    }
  }, [isSessionLoading, token, router]);

  // # ログイン状態 または 診断結果 を読み込み中の時の表示
  if (isSessionLoading || isLoading) {
    return <PageLoading />;
  }

  // # URLからdiagnosisId(診断ID)を取得できない・エラー・データがない場合のエラー表示
  // # <nav>...</nav> を使い、マイページへのリンクを表示
  // - この部分が「別のページへの移動するための領域」だと、ブラウザやスクリーンリーダーに伝えるため
  if (!diagnosisId) {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 sm:px-6 sm:py-10">
        <ErrorMessage>
          診断IDが見つかりません
        </ErrorMessage>

        <nav aria-label="診断結果エラー時の移動">
          <LinkButton href="/mypage" variant="text">
            マイページへ戻る
          </LinkButton>
        </nav>
      </main>
    );
  }

  // # tokenがない場合(未ログイン)は、リダイレクトが完了するまでLoadingを表示する
  if (!token) {
    return <PageLoading />;
  }

  // # API呼び出しエラー時の表示
  if (error) {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 sm:px-6 sm:py-10">
        <ErrorMessage>
          {error.message}
        </ErrorMessage>

        <nav aria-label="診断結果エラー時の移動">
          <LinkButton href="/mypage" variant="text">
            マイページへ戻る
          </LinkButton>
        </nav>
      </main>
    );
  }

  // # 診断結果のデータがない、取得できない場合のエラー表示
  if (!data) {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 sm:px-6 sm:py-10">
        <ErrorMessage>
          診断結果を表示できませんでした
        </ErrorMessage>

        <nav aria-label="診断結果エラー時の移動">
          <LinkButton href="/mypage" variant="text">
            マイページへ戻る
          </LinkButton>
        </nav>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      {/* # ページタイトル */}
      <header>
        <p className="text-sm font-medium text-muted">
          栄養診断
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          診断結果
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
          現在の栄養素の傾向と、おすすめ食品・料理を確認できます。
        </p>
      </header>

      {/* # レーダーチャート表示 */}
      {/*
        # section と Card は役割が違うため、section の内側へ Card を配置する

        # section
        - 内容の意味を表す
        # Card
        - 見た目を表す
      */}
      <section
        className="mt-8"
        aria-labelledby="nutrition-balance-heading"
      >
        <Card>
          <h2
            id="nutrition-balance-heading"
            className="text-xl font-bold text-foreground"
          >
            栄養素バランス
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted">
            各栄養素ごとの診断スコアを確認できます。
          </p>

          {/* # RadarChart.tsx 自体にはカードUIを持たせない */}
          <div className="mt-6">
            {/* # API から受けとった ranking を SafeRadarChart へ渡し、レーダーチャートを描画する。 */}
            <SafeRadarChart ranking={data.ranking} />
          </div>
        </Card>
      </section>

      {/* # 不足傾向ランキング表示 */}
      {/* # スコアが低い栄養素 = 不足傾向が高い栄養素  */}
      <section
        className="mt-8"
        aria-labelledby="nutrient-ranking-heading"
      >
        <div>
          {/* # 順位・栄養素名・今回の点数を表示 */}
          <h2
            id="nutrient-ranking-heading"
            className="text-xl font-bold text-foreground"
          >
            不足傾向の栄養素ランキング
          </h2>

          {/* # ランキング本体：data.ranking から表示する。 */}
          {/* # 前回との差：比較権限(canCompare)がある場合だけ、data.diffRanking から表示する。 */}
          <p className="mt-2 text-sm leading-6 text-muted">
            不足傾向が高い順に表示しています。
            {data.canCompare ? "現在のスコアと前回との差を比較して確認できます。" : "前回との比較は通常アカウントで利用できます。"}
          </p>
        </div>

        {/*
        # space-y-3
        - カード同士に余白を作り、間隔を空ける

        # article
        - ランキング1件を独立した情報として扱う
        例.
        鉄についての結果 = 1つの独立した情報
        ビタミンDについての結果 = 1つの独立した情報
        */}
        <div className="mt-4 space-y-3">
          {/* # 前回との差分付きランキング */}
          {/* # ユーザー種別が ゲスト・通常ユーザー共通で表示する */}
          {/* # ranking の配列を1件ずつ取り出して表示 */}
          {data.ranking.map((item, index) => {
            // # 比較権限(canCompare)がある場合だけ、同じ栄養素の差分を取り出す
            const difference = data.canCompare ? data.diffRanking.find((diffItem) => diffItem.nutrientId === item.nutrientId,) : undefined;

            return (
              <article
                key={item.nutrientId}
                className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-6"
              >

                <div className="flex items-start justify-between gap-4">

                  <div>
                    <p className="text-sm font-semibold text-primary">
                      {/* index は 0から始まるので 「+ 1」をする */}
                      {index + 1}位
                    </p>

                    <h3 className="text-lg font-bold text-foreground">
                      {item.nutrient}
                    </h3>
                  </div>

                  <p className="shrink-0 font-bold text-foreground">
                    {item.score}点
                  </p>
                </div>

                {/*
                  # API側(web/app/api/diagnosis/[diagnosisId]/result/route.ts) で
                  計算した今回スコア と 前回スコアとの 差分(diff) に対応する差分表示文(diffLabel) を受け取り、
                  表示する。
                */}
                {/*
                  # 表示例.
                  (+50 改善)
                  (-50 低下)
                  (0 変化なし)
                  (前回データなし)
                */}
                {/* # 通常ユーザーの比較情報がある場合だけ表示する */}
                {data.canCompare && difference && (
                  <p className="mt-2 text-sm text-muted">
                    前回との差：{difference.diffLabel}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* # 不足傾向の栄養素に対応する食品・料理・行動提案 */}
      <section
        className="mt-8"
        aria-labelledby="recommendations-heading"
      >
        <h2
          id="recommendations-heading"
          className="text-xl font-bold text-foreground"
        >
          食生活・生活習慣のヒント
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted">
          不足傾向の栄養素について、食品・料理・生活習慣の見直し候補を確認できます。
        </p>

        {/*
          # 提案(recommendations) が無い場合の分岐表示
          - recommendations が0件の場合(score が 50点未満の栄養素が存在しない)、
          改善提案は表示しない、見直し候補が無いというメッセージを表示する

          recommendationsが0件？
          ├─ はい → 見直し候補なしの文章を表示
          └─ いいえ → 提案一覧を表示


          # data.recommendations.length === 0 を確認する理由
          - 今回のAPIでは、score < 50 (49~0)に該当する栄養素だけを提案対象にしている。
          そのため、全ての栄養素が 50点以上の場合、recommendation[] (空配列) を返し、画面には何も表示されないになるのを防ぐため、
          "data.recommendations.length === 0" の場合、ユーザーに対してのメッセージを表示するようにしている。。


        */}
        {data.recommendations.length === 0 ? (
          // # 見直し候補がない場合
          <p className="mt-4 rounded-xl border border-border bg-primary-light p-4 text-sm leading-6 text-secondary">
            現在、大きな見直し候補はありません。
            <br />
            今の生活習慣を維持しましょう。
          </p>
        ) : (
          // # 見直し候補がある場合
          // - 提案対象となった栄養素を1件ずつ表示する

          // # recommendation 1件に対しては、ResultRecommendation 型の以下の内容のデータが入る
          // - nutrientId: 栄養素ID
          // - nutrient: 栄養素名
          // - score： 今回のスコア
          // - foodItems: 食品についての提案文章
          // - actionItems: 行動についての提案文章
          // - ingredients: 具体的な食品
          // - recipes: 具体的な料理

          // # recommendations.map(...)
          // - 提案対象の栄養素を1件ずつ取り出す

          // # 提案を FOOD と ACTION に分けて表示しやすくする
          // - API側で食品の提案文章と行動の提案文章に分けているため、フロント側では foodItems と actionItems をそれぞれ表示する。
          // - 具体的な食品は ingredients・料理は recipes から表示する。

          <div className="mt-4 space-y-6">
            {data.recommendations.map((recommendation) => (

              // # <article>...</article>
              // - 提案カード本体
              // - 1つの栄養素に関する提案は、それだけで独立した内容です。
              // - 1つのまとまりであることを表現するため

              // # key には、nutrientId を使用
              // - React が各栄養素を識別するために必要
              // - 提案対象の栄養素に対して、key={recommendation.nutrientId} を使用して、識別する。
              // # 提案対象 の 栄養素は、"iron","protein","vitaminD" のように 一意なので key が適している。
              // - 提案1件に対して、key={item.id} を使用して、識別する。。
              // # 提案レコードごとのDB上のID のため、一意なので key が適している。
              <article
                key={recommendation.nutrientId}
                className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-6"
              >

                <div className="flex items-center justify-between gap-4">
                  {/* # 提案対象の栄養素名と今回のスコアを表示 */}
                  <h3 className="text-lg font-bold text-foreground">
                    {recommendation.nutrient}
                  </h3>

                  <span className="shrink-0 text-sm font-medium text-muted">
                    {recommendation.score}点
                  </span>
                </div>

                {/*
                  # 文章による食品のヒント
                  - 対象の栄養素に関する食品提案の文章を表示
                */}
                {/*
                  # "foodItems.length > 0 && (...)"
                  - 食品提案(foodItems) が 1件以上存在する場合だけ、食品のヒント (見出し)を表示する。
                  - 関連する食品提案(foodItems) がない場合は、見出しも一覧も表示しない。
                  # 仮に、ある栄養素に ACTION しか登録されていない場合、
                  「食品のヒント」という見出しだけ表示されることを防ぐため
                */}
                {recommendation.foodItems.length > 0 && (
                  <div className="mt-5 border-t border-border pt-5">
                    <h4 className="text-sm font-semibold text-foreground">
                      食品のヒント
                    </h4>

                    <div className="mt-3 space-y-3">
                      {recommendation.foodItems.map((item) => (
                        <div key={item.id}>
                          <p className="text-sm font-medium text-foreground">
                            {item.title}
                          </p>

                          <p className="mt-1 text-sm leading-6 text-muted">
                            {item.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}


                {/*
                  # 具体的なおすすめ食品の提案
                  - 対象の栄養素に関する具体的な食品の提案を表示
                */}
                {/*
                  # recommendation.ingredients.length > 0
                  - 具体的な食品(ingredients)が1件以上ある場合だけ、見出しと一覧を表示する
                  - 関連する具体的な食品(ingredients)がない場合は、見出しも一覧も表示しない。
                  仮に、ある栄養素に ACTION しか登録されていない場合、
                  「おすすめ食品」という見出しだけ表示されることを防ぐため
                */}
                {recommendation.ingredients.length > 0 && (
                  <div className="mt-5 border-t border-border pt-5">
                    <h4 className="text-sm font-semibold text-foreground">
                      おすすめ食品
                    </h4>

                    <ul className="mt-3 flex flex-wrap gap-2">
                      {recommendation.ingredients.map((ingredient) => (
                        <li
                          key={ingredient.id}
                          className="rounded-full bg-primary-light px-3 py-1 text-sm font-medium text-secondary"
                        >
                          {ingredient.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}



                {/*
                  # 具体的なおすすめ料理の提案
                  - 対象の栄養素に関する具体的な料理の提案を表示
                */}
                {/*
                  # recommendation.recipes.length > 0
                  - おすすめ料理(recipes)が1件以上ある場合だけ、見出しと一覧を表示する。
                  - 関連するおすすめ料理(recipes)がない場合は、見出しも一覧も表示しない。
                  仮に、ある栄養素に ACTION しか登録されていない場合、
                  「おすすめ料理」という見出しだけ表示されることを防ぐため
                */}
                {recommendation.recipes.length > 0 && (
                  <div className="mt-5 border-t border-border pt-5">
                    <h4 className="text-sm font-semibold text-foreground">
                      おすすめ料理
                    </h4>

                    <ul className="mt-3 space-y-2">
                      {recommendation.recipes.map((recipe) => (
                        <li
                          key={recipe.id}
                          className="text-sm leading-6 text-foreground"
                        >
                          ・{recipe.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}


                {/*
                  # 文章による生活習慣のヒント
                  - 対象の栄養素に関する行動提案の文章を表示
                */}
                {/*
                  # "actionItems.length > 0 && (...)"
                  - 行動提案の文章(actionItems) が1件以上存在する場合だけ、見出しと生活習慣のヒントを表示する
                  - 関連する行動提案の文章(actionItems) がない場合は、見出しも一覧も表示しない。
                  仮に、ある栄養素に FOOD しか登録されていない場合、
                  「生活習慣のヒント」という見出しだけ表示されることを防ぐため。
                */}
                {recommendation.actionItems.length > 0 && (
                  <div className="mt-5 border-t border-border pt-5">
                    <h4 className="text-sm font-semibold text-foreground">
                      生活習慣のヒント
                    </h4>

                    <div className="mt-3 space-y-3">
                      {recommendation.actionItems.map((item) => (
                        <div key={item.id}>
                          <p className="text-sm font-medium text-foreground">
                            {item.title}
                          </p>
                          <p className="mt-1 text-sm leading-6 text-muted">
                            {item.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>


      {/*
        # flex-col
        - 縦方向に配置すると指定
        - スマホでの表示する際に適用
        # sm:flex-row
        - sm 以上の画面幅では横方向に配置に切り替えると指定
        - PC などの広い画面で表示する際に適用
       */}
      <nav
        aria-label="診断結果の移動"
        className="mt-10 flex flex-col gap-3 sm:flex-row"
      >
        {/*
          # LinkButton でページ遷移を可能にする
          - あらかじめ行き先が決まっている通常ページ移動のため LinkButton を使用する
        */}
        {/*
          # 今回の履歴詳細を見る
          → primary
          → エメラルド背景・白文字

          # マイページへ
          → secondary
          → 白背景・エメラルド枠線・エメラルド文字
        */}
        {/* # 履歴詳細ページへ の <LinkButton></LinkButton> を用意し、今回の診断ID(diagnosisId) を元に`web/app/history/[diagnosisId]/page.tsx` へ遷移可能にする */}
        {/* # primary: 主ボタン */}
        <LinkButton
          href={`/history/${diagnosisId}`}
          className="w-full sm:w-auto"
        >
          今回の履歴詳細を見る
        </LinkButton>

        {/* # マイページへ の <LinkButton></LinkButton> を用意し、`web/app/mypage/page.tsx` へ遷移可能にする */}
        {/* # secondary: 副ボタン */}
        <LinkButton
          href="/mypage"
          variant="secondary"
          className="w-full sm:w-auto"
        >
          マイページへ
        </LinkButton>
      </nav>
    </main>
  );
}
