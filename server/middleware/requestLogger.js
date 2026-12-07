// Logs one line per request when the response has been sent:
//   GET /api/books?page=2 200 12.4ms
// Only the method, URL, status and duration are logged. The request body (it can hold a
// password) and the Authorization header (it holds a token) are never read here.
export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });

  next();
}
