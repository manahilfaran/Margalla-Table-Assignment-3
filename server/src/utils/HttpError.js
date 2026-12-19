// An error that carries an HTTP status code, caught by the error handler in app.js
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = HttpError;
