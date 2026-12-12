import { join } from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { PROTO_DIR } from "../paths.js";

/**
 * @mtg-card-stock プロジェクト標準の protoLoader オプション。
 *
 * longs: String     proto3 の int64 フィールドを JavaScript の string として扱う
 * keepCase: true    フィールド名を proto 定義のままにする
 * enums: String     enum 値を数値でなく文字列で扱う
 * defaults: true    未設定フィールドにデフォルト値をセット
 * oneofs: true      oneof フィールドを仮想フィールドとして扱う
 */
export const PROTO_LOADER_OPTIONS: protoLoader.Options = {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
} as const;

/**
 * 指定された `.proto` ファイルを標準オプションおよび `includeDirs` 付きでロードする。
 */
export async function loadProtoPackage(
  protoFileName: string,
  protoBaseDir: string = PROTO_DIR,
): Promise<grpc.GrpcObject> {
  const normalizedFile = protoFileName.endsWith(".proto")
    ? protoFileName
    : `${protoFileName}.proto`;
  const packageDef = await protoLoader.load(
    join(protoBaseDir, normalizedFile),
    {
      ...PROTO_LOADER_OPTIONS,
      includeDirs: [protoBaseDir],
    },
  );
  return grpc.loadPackageDefinition(packageDef);
}

/**
 * `.proto` から指定パッケージ階層（例: `"mtg_card_stock.auth"`）の
 * `ServiceClientConstructor` を型安全に取り出す共通ヘルパー。
 */
export async function loadGrpcServiceConstructor(
  protoFileName: string,
  protoPackagePath: string,
  serviceName: string,
  protoBaseDir: string = PROTO_DIR,
): Promise<grpc.ServiceClientConstructor> {
  const root = await loadProtoPackage(protoFileName, protoBaseDir);
  let cursor: unknown = root;
  for (const segment of protoPackagePath.split(".")) {
    if (!cursor || typeof cursor !== "object" || !(segment in cursor)) {
      throw new Error(
        `Proto package segment "${segment}" not found while resolving "${protoPackagePath}.${serviceName}" from ${protoFileName}`,
      );
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  if (!cursor || typeof cursor !== "object" || !(serviceName in cursor)) {
    throw new Error(
      `Proto service "${serviceName}" not found in package "${protoPackagePath}" (${protoFileName})`,
    );
  }
  return (cursor as Record<string, grpc.ServiceClientConstructor>)[serviceName];
}
