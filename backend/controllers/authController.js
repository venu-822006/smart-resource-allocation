const jwt = require('jsonwebtoken');
const Volunteer = require('../models/Volunteer');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'secret_key', { expiresIn: '7d' });

// Password rule: only letters (upper + lower) and digits. 8–30 chars.
const PASSWORD_REGEX = /^[A-Za-z0-9]{8,30}$/;

const validatePassword = (password) => {
  if (!PASSWORD_REGEX.test(password)) {
    return 'Password must be 8–30 characters. Only uppercase letters (A-Z), lowercase letters (a-z), and numbers (0-9) are allowed. No special characters.';
  }
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter (A-Z).';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter (a-z).';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number (0-9).';
  return null; // valid
};

// ── POST /api/auth/register ───────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, location, skills, role } = req.body;

    // Password validation
    const pwError = validatePassword(password);
    if (pwError) return res.status(400).json({ success: false, message: pwError });

    const existing = await Volunteer.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });

    const volunteer = await Volunteer.create({ name, email, password, phone, location, skills, role, authProvider: 'local' });
    const token = signToken(volunteer._id);

    res.status(201).json({
      success: true, token,
      data: { id: volunteer._id, name, email, role: volunteer.role, permissions: volunteer.permissions }
    });
  } catch (err) { next(err); }
};

// ── POST /api/auth/login ──────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required' });

    const volunteer = await Volunteer.findOne({ email }).select('+password');
    if (!volunteer || !(await volunteer.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    if (volunteer.authProvider === 'google')
      return res.status(400).json({ success: false, message: 'This account uses Google Sign-In. Please log in with Google.' });

    const token = signToken(volunteer._id);
    res.json({
      success: true, token,
      data: { id: volunteer._id, name: volunteer.name, email, role: volunteer.role, permissions: volunteer.permissions }
    });
  } catch (err) { next(err); }
};

// ── GET /api/auth/me ──────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  res.json({ success: true, data: req.user });
};

// ── POST /api/auth/google ─────────────────────────────────────────────────
// Receives a Google ID token from the frontend, verifies it, and logs the user in (or creates account)
exports.googleAuth = async (req, res, next) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ success: false, message: 'Google ID token required' });

    // Verify token with Google
    const { OAuth2Client } = require('google-auth-library');
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    // Find or create user
    let user = await Volunteer.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      // New user via Google — create with volunteer role
      user = await Volunteer.create({
        name,
        email,
        googleId,
        profilePhoto: picture,
        authProvider: 'google',
        role: 'volunteer',
        location: { area: '', city: '' }
      });
    } else if (!user.googleId) {
      // Existing local account — link Google
      user.googleId = googleId;
      user.authProvider = 'google';
      user.profilePhoto = picture;
      await user.save();
    }

    const token = signToken(user._id);
    res.json({
      success: true, token,
      data: { id: user._id, name: user.name, email: user.email, role: user.role, permissions: user.permissions, profilePhoto: user.profilePhoto }
    });
  } catch (err) {
    if (err.message?.includes('Invalid token')) {
      return res.status(401).json({ success: false, message: 'Invalid Google token' });
    }
    next(err);
  }
};

// ── PATCH /api/auth/change-password ──────────────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await Volunteer.findById(req.user._id).select('+password');
    if (!await user.comparePassword(currentPassword))
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });

    const pwError = validatePassword(newPassword);
    if (pwError) return res.status(400).json({ success: false, message: pwError });

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) { next(err); }
};

// ── PATCH /api/auth/role/:id — admin only ─────────────────────────────────
exports.updateRole = async (req, res, next) => {
  try {
    const VALID_ROLES = ['volunteer','team_leader','coordinator','field_supervisor','data_analyst','ngo_partner','admin'];
    const { role } = req.body;

    if (!VALID_ROLES.includes(role))
      return res.status(400).json({ success: false, message: `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}` });

    const user = await Volunteer.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};