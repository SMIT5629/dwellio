const { body, param, validationResult } = require("express-validator");
const ExpressError = require("../utils/ExpressErrors");
const Listing = require("../models/listing.model");

const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const msg = errors.array().map((e) => e.msg).join(", ");
        throw new ExpressError(400, msg);
    }
    next();
};

// Listing schema validation
const validateListing = (checkId = true) => [
    ...(checkId ? [
        param("id")
            .notEmpty().withMessage("Listing ID is required")
            .isMongoId().withMessage("Listing ID must be a valid Mongo ID"),
    ] : []),

    body("listing.title")
        .trim()
        .notEmpty().withMessage("Title is required")
        .isLength({ min: 3 }).withMessage("Title must be at least 3 characters")
        .escape(),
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
    body("listing.category")
        .optional({ values: "falsy" })
        .trim()
        .isIn(Listing.CATEGORIES)
        .withMessage("Invalid property category"),
    body("listing.maxGuests")
        .optional({ values: "falsy" })
        .isInt({ min: 1, max: 20 })
        .withMessage("Max guests must be between 1 and 20")
        .toInt(),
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

    handleValidationErrors,
];

// Review validation
const validateReview = (checkId = true) => [
    ...(checkId ? [
        param("id")
            .notEmpty().withMessage("Listing ID is required")
            .isMongoId().withMessage("Listing ID must be a valid Mongo ID"),
    ] : []),

    body("review.rating")
        .notEmpty().withMessage("Rating is required")
        .isInt({ min: 1, max: 5 }).withMessage("Rating must be 1-5")
        .toInt(),
    body("review.comment")
        .trim()
        .notEmpty().withMessage("Comment is required")
        .isLength({ min: 3 }).withMessage("Comment must be at least 3 characters")
        .escape(),

    handleValidationErrors,
];

// Booking validation (handles redirect back with flash for better UX)
const validateBooking = [
    param("id")
        .notEmpty().withMessage("Listing ID is required")
        .isMongoId().withMessage("Listing ID must be a valid Mongo ID"),
    body("checkIn")
        .trim()
        .notEmpty().withMessage("Check-in date is required")
        .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Check-in date must be in YYYY-MM-DD format"),
    body("checkOut")
        .trim()
        .notEmpty().withMessage("Check-out date is required")
        .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Check-out date must be in YYYY-MM-DD format"),
    body("guests")
        .notEmpty().withMessage("Number of guests is required")
        .isInt({ min: 1, max: 20 }).withMessage("Guests must be between 1 and 20")
        .toInt(),

    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const msg = errors.array().map((e) => e.msg).join(", ");
            req.flash("error", msg);
            if (req.params.id && /^[a-f\d]{24}$/i.test(req.params.id)) {
                return res.redirect(`/listings/${req.params.id}`);
            }
            return res.redirect("/listings");
        }
        next();
    },
];

module.exports = {
    validateListing,
    validateReview,
    validateBooking,
};
