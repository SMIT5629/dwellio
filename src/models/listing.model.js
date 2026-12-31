const mongoose = require("mongoose");
const Review = require("./review.model");

const LISTING_CATEGORIES = [
    "Beachfront",
    "Cabin",
    "City",
    "Luxury",
    "Mountain",
    "Villa",
    "Treehouse",
    "Trending",
    "Lakefront",
    "Other",
];

const ListingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    image: {
        type: String,
        default: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?auto=format&fit=crop&w=800&q=60",
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    location: {
        type: String,
    },
    country: {
        type: String,
    },
    category: {
        type: String,
        enum: LISTING_CATEGORIES,
        default: "Other"
    },
    maxGuests: {
        type: Number,
        default: 4,
        min: 1,
        max: 20
    },
    contactdetail: {
        type: String,
    },
    holdername: {
        type: String,
    },
    reviews: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Review"
        }
    ],
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }

}, { timestamps: true });

// Indexes for search & filter performance
ListingSchema.index({ location: 1, country: 1 });
ListingSchema.index({ category: 1, price: 1, maxGuests: 1 });

// Automatically delete associated reviews, bookings, and wishlist references when a listing is deleted
ListingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        if (listing.reviews && listing.reviews.length > 0) {
            await Review.deleteMany({ _id: { $in: listing.reviews } });
        }
        const Booking = mongoose.model("Booking");
        const User = mongoose.model("User");
        await Booking.deleteMany({ listing: listing._id });
        await User.updateMany(
            { wishlist: listing._id },
            { $pull: { wishlist: listing._id } }
        );
    }
});

const Listing = mongoose.model("Listing", ListingSchema);
Listing.CATEGORIES = LISTING_CATEGORIES;

module.exports = Listing;
