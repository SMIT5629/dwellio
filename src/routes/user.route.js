const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const userControllers = require("../controllers/user.controller");
const passport = require("passport");
const { saveRedirectUrl } = require("../middlewares/auth");


router.get("/signup", userControllers.signUpForm);
router.post("/signup", wrapAsync(userControllers.signUp));
router.get("/login", userControllers.loginForm);
router.post(
    "/login",
    saveRedirectUrl,
    passport.authenticate("local", {
        failureRedirect: "/login",
        failureFlash: "Invalid username or password"
    }),
    userControllers.login
);


router.post("/login", userControllers.login);
router.get("/logout", userControllers.logout);

module.exports = router;
