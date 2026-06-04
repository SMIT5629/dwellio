const { body, param, validationResult } = require("express-validator");
const ExpressError = require("../utils/ExpressErrors");

//schema validation 

const validateListing = (checkId = true) => [
    // ID param validation if needed
    ...(checkId ? [
        param("id")
            .notEmpty().withMessage("Listing ID is required")
            .isMongoId().withMessage("Listing ID must be a valid Mongo ID")
    ] : []),

    // Body validation
    body("listing.title")
        .trim()
        .notEmpty().withMessage("Title is required")
        .isLength({ min: 3 }).withMessage("Title must be at least 3 characters")
        .escape(), // sanitize
    body("listing.description")
        .trim()
        .notEmpty().withMessage("Description is required")
        .isLength({ min: 10 }).withMessage("Description must be at least 10 characters")
        .escape(),
    body("listing.price")
        .notEmpty().withMessage("Price is required")
        .isFloat({ gt: 0 }).withMessage("Price must be positive")
        .toFloat(),
    body("listing.image")
        .custom((value, { req }) => {
            if (req.imageUrl) {
                return true;
            }

            if (!checkId && !value) {
                throw new Error("Image is required");
            }

            if (value && !/^https?:\/\/.+/i.test(value)) {
                throw new Error("Image must be valid URL");
            }

            return true;
        }),
    body("listing.contactdetail")
        .trim()
        .notEmpty().withMessage("Contact details are required")
        .escape(),
    body("listing.country")
        .trim()
        .notEmpty().withMessage("Country is required")
        .escape(),
    body("listing.location")
        .trim()
        .notEmpty().withMessage("Location is required")
        .escape(),

    // Result checking middleware
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const msg = errors.array().map(e => e.msg).join(", ");
            throw new ExpressError(400, msg);
        }
        next();
    }
];

//review validation
const validateReview = (checkId = true) => [
    //  Validate listing ID param if needed
    ...(checkId ? [
        param("id")
            .notEmpty().withMessage("Listing ID is required")
            .isMongoId().withMessage("Listing ID must be a valid Mongo ID")
    ] : []),

    //  Validate review fields
    body("review.rating")
        .notEmpty().withMessage("Rating is required")
        .isInt({ min: 1, max: 5 }).withMessage("Rating must be 1-5")
        .toInt(),
    body("review.comment")
        .trim()
        .notEmpty().withMessage("Comment is required")
        .isLength({ min: 3 }).withMessage("Comment must be at least 3 characters")
        .escape(),

    //  Result checking middleware
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const msg = errors.array().map(e => e.msg).join(", ");
            throw new ExpressError(400, msg);
        }
        next();
    }
];

module.exports = {
    validateListing,
    validateReview
};
