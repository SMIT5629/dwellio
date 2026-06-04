const multer = require("multer");
const ImageKit = require("imagekit");
const stream = require("stream");

// Initialize ImageKit
const imagekit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

// Setup multer with memory storage (no disk storage needed)
const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        // Allow only image files
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed"));
        }
    },
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
});

// Middleware to upload file to ImageKit
const uploadToImageKit = async (req, res, next) => {
    if (!req.file) {
        return next();
    }

    try {
        const fileName = `${Date.now()}-${req.file.originalname}`;
        const fileBuffer = req.file.buffer;
        
        // Determine folder based on field name
        let folder = "/listings"; // default for listings
        if (req.file.fieldname === "avatar") {
            folder = "/avatars";
        }

        // Upload to ImageKit
        const response = await imagekit.upload({
            file: fileBuffer,
            fileName: fileName,
            folder: folder,
        });

        // Attach ImageKit response to request
        req.imagekitResponse = response;
        req.imageUrl = response.url;
        next();
    } catch (error) {
        console.error("ImageKit upload error:", error);
        if (req.flash) {
            req.flash("error", "Image upload failed");
        }
        next();
    }
};

module.exports = {
    upload,
    uploadToImageKit,
};
