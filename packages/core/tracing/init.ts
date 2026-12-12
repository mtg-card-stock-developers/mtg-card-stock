import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { Resource } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { ConsoleSpanExporter } from "@opentelemetry/sdk-trace-node";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";

// サービス名は環境変数から取得し、未定義なら fallback を指定
const serviceName = process.env.OTEL_SERVICE_NAME || "mtg-card-stock-service";

const sdk = new NodeSDK({
  resource: new Resource({
    [ATTR_SERVICE_NAME]: serviceName,
  }),
  // ローカル開発やテスト用のシンプルな Console エクスポーター。
  // 本番等で OTLP (Jaeger/Zipkin等) を使う場合は `OTLPTraceExporter` に差し替え可能。
  // 今回はまず TraceID をログ（Pino）にインジェクトすることが主眼。
  traceExporter: new ConsoleSpanExporter(),
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();

// SIGTERM / SIGINT を受け取ったら SDK を綺麗にシャットダウン
process.on("SIGTERM", () => {
  sdk
    .shutdown()
    .then(() => console.log("Tracing terminated"))
    .catch((error) => console.log("Error terminating tracing", error))
    .finally(() => process.exit(0));
});

process.on("SIGINT", () => {
  sdk
    .shutdown()
    .then(() => console.log("Tracing terminated"))
    .catch((error) => console.log("Error terminating tracing", error))
    .finally(() => process.exit(0));
});
