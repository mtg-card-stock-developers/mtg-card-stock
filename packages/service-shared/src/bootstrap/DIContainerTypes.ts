export const CommonTypes = {
  Logger: Symbol.for("Logger"),
  ServerConfig: Symbol.for("ServerConfig"),
} as const;

export const ServerTypes = {
  GrpcServer: Symbol.for("GrpcServer"),
  LoggingInterceptor: Symbol.for("LoggingInterceptor"),
} as const;

export const RepoTypes = {
  DatabaseConnector: Symbol.for("DatabaseConnector"),
  ConnectionPool: Symbol.for("ConnectionPool"),
  Transaction: Symbol.for("Transaction"),
} as const;
