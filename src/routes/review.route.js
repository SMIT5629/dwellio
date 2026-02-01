const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const reviewsController = require("../controllers/review.controller");
const {validateReview} = require("../middlewares/validators")

//create review
router.post("/", validateReview(false),wrapAsync(reviewsController.createReview));

//delete review
router.delete("/:reviewId", wrapAsync(reviewsController.deleteReview));

module.exports = router;
