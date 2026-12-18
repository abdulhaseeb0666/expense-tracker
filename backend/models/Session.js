// models/Session.js

import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
{
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    refreshToken: {
        type: String,
        required: true
    },

    userAgent: {
        type: String
    },

    ipAddress: {
        type: String
    },

    isActive: {
        type: Boolean,
        default: true
    },

    expiresAt: {
        type: Date,
        required: true
    }
},
{
    timestamps: true
});

// MongoDB automatically removes documents after expiresAt has passed.
// TTL cleanup runs in the background, so deletion is not instantaneous.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model('Session', sessionSchema);

export default Session;
