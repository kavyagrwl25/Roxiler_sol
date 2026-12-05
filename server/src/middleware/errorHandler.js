export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  // Handle PostgreSQL unique-constraint violations cleanly
  if (err?.code === '23505') {
    return res.status(409).json({ message: 'An account or store with this email already exists.' });
  }

  if (err?.code === '23503') {
    return res.status(400).json({ message: 'Referenced user or store could not be found.' });
  }

  if (err?.code === '23514') {
    return res.status(400).json({ message: 'Submitted data failed database validation rules.' });
  }

  const status = err.status || 500;
  const message = status >= 500 ? 'Something went wrong on the server.' : err.message;

  if (status >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(status).json({ message });
}
