//check login middlwware

const isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;//for post login
        req.flash("error", "You must be logged in!");
        return res.redirect("/login");
    }
    next();
};


// Pre-login middleware for handling post-login redirection

const saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
};

module.exports = {
    isLoggedIn,
    saveRedirectUrl
};
