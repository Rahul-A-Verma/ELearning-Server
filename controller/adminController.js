import trycatch from "../middleware/trycatch.js";
import { Courses } from "../models/courseModel.js";
import { Lecture } from "../models/lectureModel.js";
import { rm } from "fs";
import { promisify } from "util";
import fs from "fs";
import { User } from "../models/userModel.js";

const unlinkAsync = promisify(fs.unlink);

export const createCourse = trycatch(async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "You are not authorized to create courses.",
    });
  }

  const { title, description, category, createdBy, duration, price } = req.body;
  const image = req.file;

  if (!image) {
    return res.status(400).json({ message: "Please upload an image" });
  }

  await Courses.create({
    title,
    description,
    category,
    createdBy,
    image: image.path,
    duration,
    price,
  });

  res.status(201).json({
    message: "Course Created Successfully",
  });
});

export const addLectures = trycatch(async (req, res) => {
  const course = await Courses.findById(req.params.id);

  if (!course) {
    return res.status(404).json({
      message: "No Course with this id",
    });
  }

  const { title, description } = req.body;
  const file = req.file;

  const lecture = await Lecture.create({
    title,
    description,
    video: file?.path,
    course: course._id,
  });

  res.status(201).json({
    message: "Lecture Added",
    lecture,
  });
});

export const deleteLecture = trycatch(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);

  if (!lecture) {
    return res.status(404).json({ message: "Lecture not found" });
  }

  if (lecture.video) {
    rm(lecture.video, () => {
      console.log("Video deleted");
    });
  }

  await lecture.deleteOne();

  res.json({ message: "Lecture Deleted" });
});

export const deleteCourse = trycatch(async (req, res) => {
  const course = await Courses.findById(req.params.id);

  if (!course) {
    return res.status(404).json({ message: "Course not found" });
  }

  const lectures = await Lecture.find({ course: course._id });

  await Promise.all(
    lectures.map(async (lecture) => {
      if (lecture.video) {
        try {
          await unlinkAsync(lecture.video);
        } catch (err) {
          console.log("Video file already deleted or not found");
        }
      }
    })
  );

  if (course.image) {
    rm(course.image, () => {
      console.log("image deleted");
    });
  }

  await Lecture.find({ course: req.params.id }).deleteMany();
  await course.deleteOne();
  await User.updateMany({}, { $pull: { subscription: req.params.id } });

  res.json({
    message: "Course Deleted",
  });
});

export const getAllStats = trycatch(async (req, res) => {
  const totalCourses = await Courses.countDocuments();
  const totalLectures = await Lecture.countDocuments();
  const totalUsers = await User.countDocuments();

  res.json({
    stats: { totalCourses, totalLectures, totalUsers },
  });
});

export const getAllUser = trycatch(async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id } }).select(
    "-password"
  );

  res.json({ users });
});

export const updateRole = trycatch(async (req, res) => {
  if (req.user.mainrole !== "superadmin") {
    return res.status(403).json({
      message: "This endpoint is assign to superadmin",
    });
  }

  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    return res.status(404).json({ message: "User not found" });
  }

  targetUser.role = targetUser.role === "admin" ? "user" : "admin";
  await targetUser.save();

  return res.status(200).json({
    message: `Role updated to ${targetUser.role}`,
  });
});