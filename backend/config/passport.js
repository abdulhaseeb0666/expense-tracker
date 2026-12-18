import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

const googleOptions = {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "https://expense-tracker-p3ec.onrender.com/api/auth/google/callback"
};

passport.use(
    "google",
    new GoogleStrategy(googleOptions, async (accessToken, refreshToken, profile, done) => {
        try {
            const googleEmail = profile.emails?.[0]?.value?.trim().toLowerCase();
            const verified = profile._json?.email_verified === true ||
                profile.emails?.some((email) => email.verified === true);

            if (!googleEmail || !verified) return done(null, false);
            const user = await User.findOne({ email: googleEmail });
            if (!user) return done(null, false);
            return done(null, user);
        } catch (error) {
            return done(error, null);
        }
    })
);

passport.use(
    "google-register",
    new GoogleStrategy(
        {
            ...googleOptions,
            callbackURL: "https://expense-tracker-p3ec.onrender.com/api/auth/google/register/callback"
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails?.[0]?.value?.trim().toLowerCase();
                const verified = profile._json?.email_verified === true ||
                    profile.emails?.some((item) => item.verified === true);

                if (!email || !verified) return done(null, false);
                // Pass verified Google identity to the callback; the registration
                // service checks for an existing account and returns a clear outcome.
                return done(null, {
                    name: profile.displayName?.trim() || email.split("@")[0],
                    email,
                    avatar: profile.photos?.[0]?.value || "default.png"
                });
            } catch (error) {
                return done(error, null);
            }
        }
    )
);

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user || false);
    } catch (error) {
        done(error, null);
    }
});

export default passport;
