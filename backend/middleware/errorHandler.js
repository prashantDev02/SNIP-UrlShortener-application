function errorHandler(err, req, res, next) {

    err.statusCode = err.statusCode || 500;
    err.message = err.message || "Something went wrong";

    if (process.env.NODE_ENV === "development") {
        console.error(err);
    }

    res.status(err.statusCode).json({             
        message: err.message,
        statusCode: err.statusCode,
    });
}

module.exports = errorHandler;