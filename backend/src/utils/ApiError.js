class ApiError extends Error {
  constructor(status, publicMessage, details) {
    super(publicMessage);
    this.status = status;
    this.publicMessage = publicMessage;
    this.details = details;
  }
}

module.exports = { ApiError };
