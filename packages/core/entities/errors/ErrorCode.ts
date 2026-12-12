export const ErrorCode = {
  INTERNAL_ERROR: "E0001",
  VALIDATION_ERROR: "E0002",
  NOT_FOUND: "E0003",
  ALREADY_EXISTS: "E0004",
  PERMISSION_DENIED: "E0005",
  API_UNAVAILABLE: "E0101",
  COMMAND_EXECUTION_FAILED: "E0201",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
