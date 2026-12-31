const ExpressError = require("../utils/ExpressErrors");

const wantsJson = (req) => {
    const accept = req.headers.accept || "";
    return req.xhr || accept.includes("application/json");
};

// Check login middleware
const isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        if (wantsJson(req)) {
            return res.status(401).json({
                success: false,
                message: "You must be logged in to perform this action.",
            });
        }
        // Save safe GET URL for post-login redirect
        if (req.method === "GET") {
            req.session.redirectUrl = req.originalUrl;
        } else if (req.get("Referer")) {
            req.session.redirectUrl = req.get("Referer");
        }
        req.flash("error", "You must be logged in!");
        return res.redirect("/login");
    }
    next();
};

// Pre-login middleware for handling post-login redirection
const saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
        delete req.session.redirectUrl;
    }
    next();
};

// Role-based admin authorization middleware
const isAdmin = (req, res, next) => {
    if (!req.isAuthenticated()) {
        if (wantsJson(req)) {
            return res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
        }
        if (req.method === "GET") {
            req.session.redirectUrl = req.originalUrl;
        }
        req.flash("error", "You must be logged in as an admin.");
        return res.redirect("/login");
    }

    if (req.user.role !== "admin") {
        if (wantsJson(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }
        return next(new ExpressError(403, "Access denied. Admin privileges are required."));
    }

    next();
};

module.exports = {
    isLoggedIn,
    saveRedirectUrl,
    isAdmin,
    wantsJson,
};
