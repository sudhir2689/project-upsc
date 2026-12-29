export const response = (statusCode, data, extra = {}) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...extra,
  },
  body: JSON.stringify(data),
});
