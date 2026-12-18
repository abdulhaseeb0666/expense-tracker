import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL:
                "https://expense-tracker-p3ec.onrender.com/api/auth/google/callback"
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const googleEmail = profile.emails?.[0]?.value?.trim().toLowerCase();
                const isGoogleEmailVerified =
                    profile._json?.email_verified === true ||
                    profile.emails?.some((email) => email.verified === true);

                // Require a verified Google email and an existing application account.
                // Google OAuth must not silently create a new application account.
                if (!googleEmail || !isGoogleEmailVerified) {
                    return done(null, false);
                }

                const user = await User.findOne({ email: googleEmail });

                if (!user) {
                    return done(null, false);
                }

                return done(null, user);
            } catch (error) {
                return done(error, null);
            }
        }
    )
);

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user || false);
    } catch (error) {
        done(error, null);
    }
});

export default passport;
