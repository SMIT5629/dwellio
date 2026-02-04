const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const userControllers = require("../controllers/user.controller");
const passport = require("passport");

router.get("/signup", userControllers.signUpForm);
router.post("/signup", wrapAsync(userControllers.signUp));
router.get("/login", userControllers.loginForm);
router.post("/login", (req, res, next) => {
    next();
});

router.post("/login", userControllers.login);
router.get("/logout",userControllers.logout)

module.exports = router;