import type { ErrorRequestHandler } from 'express';

export const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.status === 400 || error.status === 413) {
    res.status(error.status).json({ error: 'This draft could not be read or is too large.' });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Draft storage is unavailable. Try again.' });
};
