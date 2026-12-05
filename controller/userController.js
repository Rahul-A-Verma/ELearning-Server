import { User } from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import sendMail from "../middleware/sendMail.js";
import trycatch from "../middleware/trycatch.js";

export const registerUSer = async (req, res) => {
  try {
    const { userName, email, password } = req.body;
    const cleanEmail = email?.toLowerCase().trim();

    if (!userName || !cleanEmail || !password) {
      return res.status(400).json({
        message: "Please provide name, email, and password",
      });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        message: "User Already exists",
      });
    }

    const hashPassword = await bcrypt.hash(password, 10);
    const pendingUser = {
      userName: userName.trim(),
      email: cleanEmail,
      password: hashPassword,
    };

    const otp = Math.floor(100000 + Math.random() * 900000);
    const secret = process.env.Activation_secret || process.env.Jwt_Secret;

    if (!secret) {
      return res.status(500).json({
        message: "Server secret key is missing in environment variables",
      });
    }

    const activationToken = jwt.sign(
      {
        user: pendingUser,
        otp,
      },
      secret,
      {
        expiresIn: "5m",
      }
    );

    await sendMail(cleanEmail, "LearnNest - OTP Verification", {
      userName: pendingUser.userName,
      otp,
    });

    return res.status(200).json({
      message: "OTP sent to your mail",
      activationToken,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      message: error.message || "Failed to send OTP email",
    });
  }
};

export const verifyUser = trycatch(async (req, res) => {
  const { activationToken, otp } = req.body;

  if (!activationToken) {
    return res.status(400).json({
      message: "Activation token missing. Please register again.",
    });
  }

  const secret = process.env.Activation_secret || process.env.Jwt_Secret;
  let verify;
  try {
    verify = jwt.verify(activationToken, secret);
  } catch (err) {
    return res.status(400).json({
      message: "OTP expired or invalid token",
    });
  }

  if (!verify) {
    return res.status(400).json({
      message: "OTP expired",
    });
  }

  if (Number(verify.otp) !== Number(otp)) {
    return res.status(400).json({
      message: "Wrong OTP",
    });
  }

  const alreadyExists = await User.findOne({ email: verify.user.email });
  if (!alreadyExists) {
    await User.create({
      userName: verify.user.userName,
      email: verify.user.email,
      password: verify.user.password,
    });
  }

  return res.status(200).json({
    message: "User registered successfully",
  });
});

export const loginUser = trycatch(async (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = email?.toLowerCase().trim();

  const user = await User.findOne({ email: cleanEmail });
  if (!user) {
    return res.status(400).json({
      message: "Email not found",
    });
  }

  const matchPassword = await bcrypt.compare(password, user.password);
  if (!matchPassword) {
    return res.status(400).json({
      message: "Wrong password",
    });
  }

  const token = jwt.sign({ _id: user._id }, process.env.Jwt_Secret, {
    expiresIn: "15d",
  });

  const safeUser = user.toObject();
  delete safeUser.password;

  return res.json({
    message: `Welcome ${user.userName}`,
    token,
    user: safeUser,
  });
});

export const myProfile = trycatch(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  return res.json({ user });
});