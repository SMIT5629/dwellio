const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const userControllers = require("../controllers/user.controller");

router.get("/signup", userControllers.signUpForm);
router.post("/signup", wrapAsync(userControllers.signUp));


module.exports = router;