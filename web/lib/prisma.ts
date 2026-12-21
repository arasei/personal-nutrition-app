// web/lib/prisma.ts

// 【全体の概要】
// # サーバー側のPrisma接続インスタンス(実体)。


// 【役割】
// # 定義
// - `globalThis` にあるPrismaClientを再利用し、なければ新規作成したものを `prisma` としてexportする。

// # 処理
// - `NODE_ENV !== "production"` のときにインスタンスをglobalThisへ保存する。
// - 開発時のモジュール再読込によるインスタンス増加を抑える構造になっている。

// # 関連
// - 各診断APIが利用する。
// - DB接続先は `schema.prisma` の `DATABASE_URL`。
// - 接続・クエリエラーのHTTP変換は各APIのcatchが行う。
// - seed は このexportを使わず専用のPrismaClientを作る。



import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient();

if ( process.env.NODE_ENV !== "production" ) globalForPrisma.prisma = prisma;
