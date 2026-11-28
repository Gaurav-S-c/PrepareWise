
export function notFoundHandler(req, res) {
  return res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested API endpoint does not exist."
    }
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status =
    Number.isInteger(err.status) &&
    err.status >= 400 &&
    err.status < 500
      ? err.status
      : 500;

  if (status >= 500) {
    console.error("API request failed:", {
      method: req.method,
      path: req.path,
      error: err.message
    });
  }

  return res.status(status).json({
    error: {
      code: status === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
      message:
        status === 500
          ? "An unexpected server error occurred."
          : err.message
    }
  });
}
