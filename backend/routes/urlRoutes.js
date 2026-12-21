const express = require('express');
const {GenerateNewShortnerUrl, getAnalytics, getMyUrls, deleteUrl} = require('../controller/urlController');
const limiter = require('../middleware/rateLimiter');
const router = express.Router();

// generate url shortid
router.post('/', limiter, GenerateNewShortnerUrl);  

// get analytics
router.get('/analytics/:shortId', getAnalytics);

router.get("/", getMyUrls);

router.delete("/:id", deleteUrl);

module.exports = router;